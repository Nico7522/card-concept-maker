import { inject, Injectable } from '@angular/core';
import { FormGroup } from '@angular/forms';
import {
  catchError,
  forkJoin,
  map,
  Observable,
  of,
  switchMap,
  throwError,
} from 'rxjs';

import { Card, CardApiService, Standby } from '~/src/entities/card';
import { CardForm } from '../model/card-form-interface';
import { TransformationMode } from '../model/transformation-mode.type';
import {
  UpdateCardParams,
  UpdateCardWithTransformationParams,
} from '../model/update-card-params.interface';
import { buildCardData } from '../lib/build-card-data';
import { buildStandby } from '../lib/build-standby';
import { getArtworkUploadErrorMessage } from '../lib/get-artwork-upload-error-message';
import {
  ArtworkService,
  AuthService,
  ErrorToastService,
  GameDataService,
} from '~/src/shared/api';

export interface CreateCardParams {
  mainForm: FormGroup<CardForm>;
  mainArtwork: FormData | null;
  /** Listed in the gallery. Applies to the transformed card too. */
  isPublic: boolean;
}

export interface CreateCardWithStandbyParams extends CreateCardParams {
  // Forms of the standby forms (empty without standby skill)
  standbyForms: FormGroup<CardForm>[];
  // Artwork picked for each standby form (0: 2nd form, 1: 3rd form)
  standbyArtworks: (FormData | null)[];
}

export interface CreateCardWithTransformationParams extends CreateCardParams {
  mode: TransformationMode;
  existingCardId: string | null;
  transformedForm: FormGroup<CardForm> | null;
  transformedArtwork: FormData | null;
}

@Injectable({
  providedIn: 'root',
})
export class CardPersistenceService {
  readonly #authService = inject(AuthService);
  readonly #cardApiService = inject(CardApiService);
  readonly #artworkService = inject(ArtworkService);
  readonly #gameDataService = inject(GameDataService);
  readonly #errorToastService = inject(ErrorToastService);

  // --- Create ---

  createCard(params: CreateCardParams): Observable<{ id: string }> {
    const { mainForm, mainArtwork, isPublic } = params;
    const cardData = { ...this.#buildCard(mainForm), isPublic };

    return this.#cardApiService.createCard(cardData).pipe(
      switchMap((docRef) => this.#handleArtwork(docRef.id, mainArtwork)),
      map((id) => ({ id })),
    );
  }

  /**
   * Creates a card with a standby skill: its standby forms are part of the
   * card document. Their artworks are uploaded first, so the card is written once.
   */
  createCardWithStandby(
    params: CreateCardWithStandbyParams,
  ): Observable<{ id: string }> {
    const { mainForm, mainArtwork, isPublic, standbyForms, standbyArtworks } =
      params;

    return this.#uploadStandbyArtworks(standbyForms, standbyArtworks, []).pipe(
      switchMap((artworks) => {
        const standby = this.#buildStandby(mainForm, standbyForms, artworks);
        const cardData = {
          ...this.#buildCard(mainForm),
          ...(standby && { standby }),
          isPublic,
        };
        return this.#cardApiService.createCard(cardData).pipe(
          catchError((error: unknown) =>
            this.#rollbackStandbyArtworks(artworks, [], error),
          ),
          switchMap((docRef) => this.#handleArtwork(docRef.id, mainArtwork)),
          map((id) => ({ id })),
        );
      }),
    );
  }

  createCardWithTransformation(
    params: CreateCardWithTransformationParams,
  ): Observable<{ id: string }> {
    const {
      mainForm,
      mainArtwork,
      mode,
      existingCardId,
      transformedForm,
      transformedArtwork,
      isPublic,
    } = params;

    if (mode === 'select' && existingCardId) {
      const cardData = {
        ...this.#buildCard(mainForm, { transformedCardId: existingCardId }),
        isPublic,
      };
      return this.#persistNewCard(cardData, mainArtwork).pipe(
        switchMap(({ id }) =>
          // Linked cards share the same visibility
          this.#cardApiService
            .linkToBaseCard(existingCardId, id, isPublic)
            .pipe(map(() => ({ id }))),
        ),
      );
    }

    if (mode === 'existing' && transformedForm) {
      return this.#createWithNewTransformation(
        mainForm,
        mainArtwork,
        transformedForm,
        transformedArtwork,
        isPublic,
      );
    }

    return this.createCard({ mainForm, mainArtwork, isPublic });
  }

  // --- Update ---

  updateCard(params: UpdateCardParams): Observable<{ id: string }> {
    const {
      baseCardId,
      mainForm,
      mainArtwork,
      currentArtwork,
      previousTransformedCardId,
      currentStandby,
      standbyForms,
      standbyArtworks,
    } = params;
    const currentStandbyArtworks = this.#getStandbyArtworks(currentStandby);

    return this.#uploadStandbyArtworks(
      standbyForms,
      standbyArtworks,
      currentStandbyArtworks,
    ).pipe(
      switchMap((artworks) => {
        const standby = this.#buildStandby(mainForm, standbyForms, artworks);
        // Built without link ids: the base card no longer has a transformation
        const cardData = {
          ...this.#buildCard(mainForm),
          ...(standby && { standby }),
        };
        return this.#cardApiService.updateCard(baseCardId, cardData).pipe(
          catchError((error: unknown) =>
            this.#rollbackStandbyArtworks(
              artworks,
              currentStandbyArtworks,
              error,
            ),
          ),
          switchMap(() =>
            this.#handleArtwork(baseCardId, mainArtwork, currentArtwork),
          ),
          switchMap(() =>
            this.#unlinkPreviousTransformedCard(previousTransformedCardId),
          ),
          switchMap(() =>
            this.#deleteUnusedStandbyArtworks(
              currentStandbyArtworks,
              this.#getStandbyArtworks(standby ?? null),
            ),
          ),
        );
      }),
      map(() => ({ id: baseCardId })),
    );
  }

  updateCardWithTransformation(
    params: UpdateCardWithTransformationParams,
  ): Observable<{ id: string }> {
    const {
      baseCardId,
      mainForm,
      mainArtwork,
      currentArtwork,
      mode,
      transformedCardId,
      transformedForm,
      transformedArtwork,
      currentTransformedArtwork,
      previousTransformedCardId,
      currentStandby,
    } = params;
    // A card with a transformation has no standby skill: the update removes
    // the one it may have had, with the artworks of its standby forms
    const removeStandbyArtworks$ = this.#deleteUnusedStandbyArtworks(
      this.#getStandbyArtworks(currentStandby),
      [],
    );

    // Mode 'select': link to an existing card (no form, just the ID)
    if (mode === 'select' && transformedCardId) {
      const cardData = this.#buildCard(mainForm, { transformedCardId });
      // Link the selected card first: if it no longer exists, nothing is changed
      return this.#cardApiService
        .linkToBaseCard(transformedCardId, baseCardId)
        .pipe(
          switchMap(() =>
            this.#cardApiService.updateCard(baseCardId, cardData),
          ),
          switchMap(() =>
            this.#handleArtwork(baseCardId, mainArtwork, currentArtwork),
          ),
          switchMap(() =>
            this.#unlinkPreviousTransformedCard(
              previousTransformedCardId,
              transformedCardId,
            ),
          ),
          switchMap(() => removeStandbyArtworks$),
          map(() => ({ id: baseCardId })),
        );
    }

    // Mode 'existing': create or update the transformed card with form data
    if (mode === 'existing' && transformedForm) {
      return this.#updateWithTransformation(
        baseCardId,
        mainForm,
        mainArtwork,
        currentArtwork,
        transformedForm,
        transformedArtwork,
        transformedCardId,
        currentTransformedArtwork,
      ).pipe(
        switchMap((result) => removeStandbyArtworks$.pipe(map(() => result))),
      );
    }

    return this.updateCard(params);
  }

  // --- Private helpers ---

  #buildCard(
    form: FormGroup<CardForm>,
    linkIds?: { transformedCardId?: string; baseCardId?: string },
  ): Card {
    const user = this.#authService.user();
    return buildCardData(
      form,
      {
        categories: this.#gameDataService.categories(),
        links: this.#gameDataService.links(),
        passiveConditionActivation:
          this.#gameDataService.passiveConditionActivation(),
      },
      { displayName: user?.displayName ?? null, uid: user?.uid ?? '' },
      linkIds,
    );
  }

  #buildStandby(
    mainForm: FormGroup<CardForm>,
    standbyForms: FormGroup<CardForm>[],
    artworks: (string | null)[],
  ): Standby | undefined {
    return buildStandby(
      mainForm,
      standbyForms,
      {
        categories: this.#gameDataService.categories(),
        links: this.#gameDataService.links(),
        passiveConditionActivation:
          this.#gameDataService.passiveConditionActivation(),
      },
      artworks,
    );
  }

  // Saved artwork of each standby form (0: 2nd form, 1: 3rd form)
  #getStandbyArtworks(standby: Standby | null): (string | null)[] {
    return (standby?.forms ?? []).map((form) => form.artwork ?? null);
  }

  /**
   * Uploads the artworks picked for the standby forms and returns the artwork
   * of each form: the uploaded one, otherwise the saved one while its form
   * still shows it (a form removed then added again starts without artwork).
   * Only the forms the card still has are handled: a file picked for a removed
   * form is not uploaded.
   * A failed upload (e.g. image rejected by the moderation) keeps the previous
   * artwork and is reported: the card is still saved, like with its main artwork.
   */
  #uploadStandbyArtworks(
    standbyForms: FormGroup<CardForm>[],
    pickedArtworks: (FormData | null)[],
    currentArtworks: (string | null)[],
  ): Observable<(string | null)[]> {
    const uploads$ = standbyForms.map((form, index) => {
      const current = currentArtworks[index] ?? null;
      const picked = pickedArtworks[index] ?? null;
      if (!picked) {
        // The artwork field only exists for a signed-in user
        const isStillShown =
          !!current && form.get('artwork')?.value === current;
        return of(isStillShown ? current : null);
      }
      return this.#artworkService.patchArtworkImage(picked).pipe(
        map((response): string | null => response.filename),
        catchError((error: unknown) => {
          this.#errorToastService.showToast(
            getArtworkUploadErrorMessage(error),
            { persistent: true },
          );
          return of(current);
        }),
      );
    });
    return uploads$.length ? forkJoin(uploads$) : of([]);
  }

  /**
   * The card could not be written: the artworks uploaded for it are deleted
   * (the ones it already had are kept), then the error goes on.
   */
  #rollbackStandbyArtworks(
    artworks: (string | null)[],
    currentArtworks: (string | null)[],
    error: unknown,
  ): Observable<never> {
    return this.#deleteUnusedStandbyArtworks(artworks, currentArtworks).pipe(
      switchMap(() => throwError(() => error)),
    );
  }

  /**
   * Deletes the artwork files of standby forms the card no longer uses
   * (replaced artwork, removed form or standby skill). The card is already
   * saved at this point: a failed deletion must not fail the save.
   */
  #deleteUnusedStandbyArtworks(
    previousArtworks: (string | null)[],
    keptArtworks: (string | null)[],
  ): Observable<void> {
    const unused = previousArtworks.filter(
      (artwork): artwork is string =>
        !!artwork && !keptArtworks.includes(artwork),
    );
    if (!unused.length) return of(undefined);
    return forkJoin(
      unused.map((artwork) =>
        this.#artworkService
          .deleteArtwork(artwork)
          .pipe(catchError(() => of(null))),
      ),
    ).pipe(map(() => undefined));
  }

  // Removes the base card link from the card that was the transformed form,
  // unless it is still the one linked after the update
  #unlinkPreviousTransformedCard(
    previousTransformedCardId: string | null,
    currentTransformedCardId: string | null = null,
  ): Observable<void> {
    if (
      !previousTransformedCardId ||
      previousTransformedCardId === currentTransformedCardId
    ) {
      return of(undefined);
    }
    return this.#cardApiService.unlinkFromBaseCard(previousTransformedCardId);
  }

  #persistNewCard(
    cardData: Card,
    artwork: FormData | null,
  ): Observable<{ id: string }> {
    return this.#cardApiService.createCard(cardData).pipe(
      switchMap((docRef) => this.#handleArtwork(docRef.id, artwork)),
      map((id) => ({ id })),
    );
  }

  #createWithNewTransformation(
    mainForm: FormGroup<CardForm>,
    mainArtwork: FormData | null,
    transformedForm: FormGroup<CardForm>,
    transformedArtwork: FormData | null,
    isPublic: boolean,
  ): Observable<{ id: string }> {
    // 1. Create the base card first (without transformedCardId)
    const mainCardData = { ...this.#buildCard(mainForm), isPublic };

    return this.#cardApiService.createCard(mainCardData).pipe(
      switchMap((mainDocRef) =>
        this.#handleArtwork(mainDocRef.id, mainArtwork).pipe(
          map((mainCardId) => mainCardId),
        ),
      ),
      switchMap((mainCardId) => {
        // 2. Create the transformed card with baseCardId
        const transformedCardData = {
          ...this.#buildCard(transformedForm, { baseCardId: mainCardId }),
          isPublic,
        };

        return this.#cardApiService.createCard(transformedCardData).pipe(
          switchMap((transformedDocRef) =>
            this.#handleArtwork(transformedDocRef.id, transformedArtwork),
          ),
          switchMap((transformedCardId) => {
            // 3. Update the base card with transformedCardId
            const updatedMainCardData = this.#buildCard(mainForm, {
              transformedCardId,
            });
            return this.#cardApiService
              .updateCard(mainCardId, updatedMainCardData)
              .pipe(map(() => ({ id: mainCardId })));
          }),
        );
      }),
    );
  }

  #updateWithTransformation(
    baseCardId: string,
    mainForm: FormGroup<CardForm>,
    mainArtwork: FormData | null,
    currentArtwork: string | null,
    transformedForm: FormGroup<CardForm>,
    transformedArtwork: FormData | null,
    existingTransformedCardId: string | null,
    currentTransformedArtwork: string | null,
  ): Observable<{ id: string }> {
    // Build transformed card data with baseCardId preserved
    const transformedCardData = this.#buildCard(transformedForm, {
      baseCardId,
    });

    // If transformed card already exists, update it; otherwise create new
    const transformedCard$ = existingTransformedCardId
      ? this.#cardApiService
          .updateCard(existingTransformedCardId, transformedCardData)
          .pipe(
            switchMap(() =>
              this.#handleArtwork(
                existingTransformedCardId,
                transformedArtwork,
                currentTransformedArtwork,
              ),
            ),
          )
      : this.#cardApiService
          .createCard(transformedCardData)
          .pipe(
            switchMap((docRef) =>
              this.#handleArtwork(docRef.id, transformedArtwork),
            ),
          );

    return transformedCard$.pipe(
      switchMap((transformedId) => {
        const mainCardData = this.#buildCard(mainForm, {
          transformedCardId: transformedId,
        });
        return this.#cardApiService
          .updateCard(baseCardId, mainCardData)
          .pipe(
            switchMap(() =>
              this.#handleArtwork(baseCardId, mainArtwork, currentArtwork),
            ),
          );
      }),
      map(() => ({ id: baseCardId })),
    );
  }

  #handleArtwork(
    cardId: string,
    artwork: FormData | null,
    currentArtwork: string | null = null,
  ): Observable<string> {
    if (!artwork) {
      return of(cardId);
    }

    return this.#artworkService.patchArtworkImage(artwork).pipe(
      switchMap((response) =>
        this.#artworkService.patchArtworkName(cardId, response.filename),
      ),
      // The new artwork is saved at this point: failing to delete the previous
      // file (already missing, or an old file without owner prefix that the API
      // refuses to delete) must not be reported as a save failure
      switchMap(() =>
        currentArtwork
          ? this.#artworkService
              .deleteArtwork(currentArtwork)
              .pipe(catchError(() => of(null)))
          : of(null),
      ),
      map(() => cardId),
      catchError((error: unknown) => {
        // Upload (e.g. image rejected by the moderation) or Firestore update
        // failed: the card is saved but its artwork is not
        this.#errorToastService.showToast(getArtworkUploadErrorMessage(error), {
          persistent: true,
        });
        return of(cardId);
      }),
    );
  }
}

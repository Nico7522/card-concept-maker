import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
} from '@angular/core';
import {
  ControlContainer,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ErrorComponent } from '~/src/shared/ui';
import { NgOptionComponent, NgSelectComponent } from '@ng-select/ng-select';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '~/src/shared/api';
import { CardForm } from '../model/card-form-interface';
import { ActiveSkillFormComponent } from './active-skill-form/active-skill-form.component';
import { ArtworkFormComponent } from './artwork-form/artwork-form.component';
import { BaseStatFormComponent } from './base-stat-form/base-stat-form.component';
import { CategoriesFormComponent } from './categories-form/categories-form.component';
import { DomainFormComponent } from './domain-form/domain-form.component';
import { LinksFormComponent } from './links-form/links-form.component';
import { PassiveFormComponent } from './passive-form/passive-form.component';
import { SuperAttackFormComponent } from './super-attack-form/super-attack-form.component';
import { StandbyFormComponent } from './standby-form/standby-form.component';
import { ExchangeFormComponent } from './exchange-form/exchange-form.component';
import { StandbyFormCount } from '../model/standby-form-group-interface';

// Same limit as the Firestore security rules (cards: cardName.size() <= 100)
export const CARD_NAME_MAX_LENGTH = 100;

export interface TransformationChangedEvent {
  hasTransformation: boolean;
}

export interface StandbyChangedEvent {
  formCount: StandbyFormCount;
}

export interface ExchangeChangedEvent {
  hasExchange: boolean;
}

// Skills that exclude each other: why another one is not available
const TRANSFORMATION_REASON = 'the active skill already transforms the card';
const STANDBY_REASON = 'the card already has a standby skill';
const EXCHANGE_REASON = 'the card already has a reversible exchange';
const DOMAIN_REASON = 'the card already has a domain';

@Component({
  selector: 'app-card-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BaseStatFormComponent,
    CategoriesFormComponent,
    ActiveSkillFormComponent,
    ArtworkFormComponent,
    DomainFormComponent,
    LinksFormComponent,
    PassiveFormComponent,
    SuperAttackFormComponent,
    StandbyFormComponent,
    ExchangeFormComponent,
    ErrorComponent,
    NgSelectComponent,
    NgOptionComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './card-form.component.html',
  styleUrl: './card-form.component.css',
  viewProviders: [
    {
      provide: ControlContainer,
      useFactory: () => inject(ControlContainer, { skipSelf: true }),
    },
  ],
})
export class CardFormComponent implements OnInit, OnDestroy {
  readonly #parentContainer = inject(ControlContainer);
  readonly #destroyRef = inject(DestroyRef);
  readonly #authService = inject(AuthService);
  user = this.#authService.user;
  artwork = output<FormData>();

  // Signal informing the parent component that the active skill has a transformation
  transformationChanged = output<TransformationChangedEvent>();
  controlKey = input.required<string>();
  label = input.required<string>();
  allowTransformation = input<boolean>(true);
  // Signal informing the parent component of the number of forms (standby skill)
  standbyChanged = output<StandbyChangedEvent>();
  // False on the standby forms: they cannot have a standby skill
  allowStandby = input<boolean>(true);
  // False on the 2nd form of a standby skill: its super attacks are optional
  areSuperAttacksRequired = input<boolean>(true);
  // Signal informing the parent component that the card has an exchange
  exchangeChanged = output<ExchangeChangedEvent>();
  // False on every other form than the first one: they cannot have an exchange
  allowExchange = input<boolean>(true);
  // False on the 2nd form of an exchange: it cannot have a domain
  allowDomain = input<boolean>(true);
  // A card has at most one of: a transformation, a standby skill, an exchange.
  // A card with an exchange has no domain either.
  hasTransformation = signal(false);
  hasStandby = signal(false);
  hasExchange = signal(false);
  hasDomain = signal(false);
  readonly transformationUnavailableReason = computed(
    () =>
      (this.hasStandby() && STANDBY_REASON) ||
      (this.hasExchange() && EXCHANGE_REASON) ||
      null,
  );
  readonly standbyUnavailableReason = computed(
    () =>
      (this.hasTransformation() && TRANSFORMATION_REASON) ||
      (this.hasExchange() && EXCHANGE_REASON) ||
      null,
  );
  readonly exchangeUnavailableReason = computed(
    () =>
      (this.hasTransformation() && TRANSFORMATION_REASON) ||
      (this.hasStandby() && STANDBY_REASON) ||
      (this.hasDomain() && DOMAIN_REASON) ||
      null,
  );
  readonly domainUnavailableReason = computed(() =>
    this.hasExchange() ? EXCHANGE_REASON : null,
  );
  isLegendary = signal(false);
  readonly cardNameMaxLength = CARD_NAME_MAX_LENGTH;
  get cardForm(): FormGroup<CardForm> {
    return this.parentFormGroup.get(this.controlKey()) as FormGroup<CardForm>;
  }

  get parentFormGroup(): FormGroup {
    return this.#parentContainer.control as FormGroup;
  }

  ngOnDestroy(): void {
    this.parentFormGroup.removeControl(this.controlKey());
  }

  ngOnInit(): void {
    this.parentFormGroup.addControl(
      this.controlKey(),
      new FormGroup<CardForm>({
        cardName: new FormControl('', {
          nonNullable: true,
          validators: [
            Validators.required,
            Validators.maxLength(CARD_NAME_MAX_LENGTH),
          ],
        }),
        type: new FormControl('teq', {
          nonNullable: true,
          validators: [Validators.required],
        }),
        class: new FormControl('super', {
          nonNullable: true,
          validators: [Validators.required],
        }),
        leaderSkill: new FormControl('', {
          nonNullable: true,
          validators: [Validators.required],
        }),
        isLegendary: new FormControl(false, {
          nonNullable: true,
          validators: [Validators.required],
        }),
      } as CardForm),
    );
    this.parentFormGroup
      .get(this.controlKey())
      ?.get('isLegendary')
      ?.valueChanges?.pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((value) => {
        this.isLegendary.set(value as boolean);
        // The ultra super attack is only required for an LR: without this, its
        // error would stay (hidden) once the card is back to UR
        this.cardForm.get('superAttack')?.updateValueAndValidity();
      });
  }

  handleArtwork(formData: FormData) {
    this.artwork.emit(formData);
  }

  handleTransformationChanged(hasTransformation: boolean) {
    this.hasTransformation.set(hasTransformation);
    this.transformationChanged.emit({ hasTransformation });
  }

  handleStandbyChanged(formCount: StandbyFormCount) {
    this.hasStandby.set(formCount > 1);
    this.standbyChanged.emit({ formCount });
  }

  handleExchangeChanged(hasExchange: boolean) {
    this.hasExchange.set(hasExchange);
    this.exchangeChanged.emit({ hasExchange });
  }
}

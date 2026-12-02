import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { CardApiService } from '~/src/entities/card';
import { ErrorToastService } from '~/src/shared/api';
import { VisibilityToggleComponent } from '../visibility-toggle/visibility-toggle.component';

/**
 * Visibility toggle of a saved card, for its owner: each change is saved
 * right away, and undone if the save fails.
 */
@Component({
  selector: 'app-change-visibility',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VisibilityToggleComponent],
  template: `
    <app-visibility-toggle
      [isPublic]="isPublic()"
      (isPublicChange)="onChange($event)"
      [disabled]="isSaving()"
    />
  `,
})
export class ChangeVisibilityComponent {
  readonly #cardApiService = inject(CardApiService);
  readonly #errorToastService = inject(ErrorToastService);
  readonly #destroyRef = inject(DestroyRef);

  /** The card and, if it has one, its linked card: they share the visibility */
  readonly cardIds = input.required<string[]>();
  /** Saved visibility of the card */
  readonly savedIsPublic = input.required<boolean>();

  // Shown value: follows the saved one, changed right away on a click
  readonly isPublic = linkedSignal(() => this.savedIsPublic());
  readonly isSaving = signal(false);

  onChange(isPublic: boolean) {
    const previous = this.isPublic();
    if (isPublic === previous || this.isSaving()) return;

    this.isPublic.set(isPublic);
    this.isSaving.set(true);
    this.#cardApiService
      .setVisibility(this.cardIds(), isPublic)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: () => this.isSaving.set(false),
        error: () => {
          this.isPublic.set(previous);
          this.isSaving.set(false);
          this.#errorToastService.showToast(
            'The visibility of the card could not be changed',
          );
        },
      });
  }
}

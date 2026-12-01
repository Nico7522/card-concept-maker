import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';

/** Offers to restore or discard a draft found when the page opens */
@Component({
  selector: 'app-draft-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="dokkan-panel draft-banner" role="region" aria-label="Unsaved draft">
      <div class="flex flex-col gap-1 min-w-0">
        <p class="draft-banner__title">You have an unsaved draft</p>
        <p class="text-sm text-gray-400">
          Last saved {{ savedAtLabel() }}. The artwork is not kept in
          drafts: you will need to choose it again.
        </p>
      </div>
      <div class="flex gap-3 shrink-0">
        <button type="button" class="dokkan-btn" (click)="discard.emit()">Discard</button>
        <button type="button" class="dokkan-btn is-active" (click)="restore.emit()">Restore</button>
      </div>
    </section>
  `,
  styles: `
    .draft-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 1rem 1.25rem;
      margin-bottom: 2rem;
      border-left: 3px solid var(--logo-yellow);
    }
    .draft-banner__title {
      font-family: var(--font-logo);
      color: var(--logo-yellow);
    }
  `,
})
export class DraftBannerComponent {
  /** Time of the last save of the draft (ms since epoch) */
  readonly savedAt = input.required<number>();
  // Formatted by the browser (Intl) rather than DatePipe, whose code would be
  // added to the initial bundle
  readonly savedAtLabel = computed(() =>
    new Date(this.savedAt()).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
  );
  readonly restore = output<void>();
  readonly discard = output<void>();
}

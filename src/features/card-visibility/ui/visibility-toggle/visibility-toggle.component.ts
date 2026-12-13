import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroGlobeAlt, heroLink } from '@ng-icons/heroicons/outline';

/**
 * Public / Unlisted choice of a card. Public cards are listed in the gallery,
 * unlisted ones are not, but anyone who has their link can still see them (and
 * send them Ki): "private" would be misleading.
 */
@Component({
  selector: 'app-visibility-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon],
  viewProviders: [provideIcons({ heroGlobeAlt, heroLink })],
  template: `
    <div class="visibility-toggle" role="group" aria-label="Card visibility">
      <button
        type="button"
        class="visibility-toggle__option"
        [class.is-selected]="isPublic()"
        [attr.aria-pressed]="isPublic()"
        [disabled]="disabled()"
        (click)="isPublic.set(true)"
      >
        <ng-icon name="heroGlobeAlt" size="18" aria-hidden="true" />
        Public
      </button>
      <button
        type="button"
        class="visibility-toggle__option"
        [class.is-selected]="!isPublic()"
        [attr.aria-pressed]="!isPublic()"
        [disabled]="disabled()"
        (click)="isPublic.set(false)"
      >
        <ng-icon name="heroLink" size="18" aria-hidden="true" />
        Unlisted
      </button>
    </div>
  `,
  styles: `
    /* Two options in one frame, cut corners like .dokkan-btn */
    .visibility-toggle {
      display: inline-flex;
      height: 44px;
      background: var(--logo-panel);
      box-shadow: inset 0 0 0 2px var(--logo-line-strong);
      clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
    }
    .visibility-toggle__option {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 0 16px;
      border: 0;
      background: transparent;
      cursor: pointer;
      color: var(--logo-text);
      opacity: 0.6;
      font-family: var(--font-logo);
      font-size: 14px;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      transition: color 0.15s, opacity 0.15s, background 0.15s;
    }
    .visibility-toggle__option ng-icon {
      color: var(--logo-orange);
    }
    .visibility-toggle__option:hover:not(:disabled) {
      opacity: 1;
    }
    .visibility-toggle__option.is-selected {
      opacity: 1;
      color: #1a1a1a;
      background: var(--logo-yellow);
    }
    .visibility-toggle__option.is-selected ng-icon {
      color: #1a1a1a;
    }
    .visibility-toggle__option:focus-visible {
      outline: none;
      opacity: 1;
      box-shadow: inset 0 0 0 3px var(--logo-orange);
    }
    .visibility-toggle__option:disabled {
      cursor: not-allowed;
    }
  `,
})
export class VisibilityToggleComponent {
  /** true: listed in the gallery */
  readonly isPublic = model.required<boolean>();
  /** While a change is being saved */
  readonly disabled = input(false);
}

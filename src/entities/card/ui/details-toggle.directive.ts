import { Directive, ElementRef, inject, signal } from '@angular/core';

/**
 * Makes a card row show its full text on click / tap, like in the game.
 * A second click, Escape or a click elsewhere closes it. The row can be
 * reached with Tab and opened with Enter or Space.
 *
 * Usage: <div appDetailsToggle #row="detailsToggle"> @if (row.isOpen()) {...} </div>
 */
@Directive({
  selector: '[appDetailsToggle]',
  exportAs: 'detailsToggle',
  host: {
    role: 'button',
    tabindex: '0',
    // Outline only when reached with the keyboard
    class:
      'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300',
    '[attr.aria-expanded]': 'isOpen()',
    '(click)': 'toggle()',
    '(keydown.enter)': 'onKey($event)',
    '(keydown.space)': 'onKey($event)',
    '(document:keydown.escape)': 'close()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class DetailsToggleDirective {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly isOpen = signal(false);

  toggle() {
    this.isOpen.update((open) => !open);
  }

  close() {
    this.isOpen.set(false);
  }

  onKey(event: Event) {
    // Space would scroll the page
    event.preventDefault();
    this.toggle();
  }

  onDocumentClick(event: MouseEvent) {
    if (!this.#host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }
}

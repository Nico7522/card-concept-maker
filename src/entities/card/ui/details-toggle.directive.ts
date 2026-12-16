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
    '(click)': 'onClick($event)',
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

  onClick(event: MouseEvent) {
    // A button of the row (e.g. Details) does its own action: the row stays as is
    if (this.#isOnInnerButton(event)) return;
    this.toggle();
  }

  onKey(event: Event) {
    // Enter on a button of the row clicks it: same as onClick
    if (this.#isOnInnerButton(event)) return;
    // Space would scroll the page
    event.preventDefault();
    this.toggle();
  }

  #isOnInnerButton(event: Event): boolean {
    const button = (event.target as HTMLElement | null)?.closest('button');
    return !!button && this.#host.nativeElement.contains(button);
  }

  onDocumentClick(event: MouseEvent) {
    if (!this.#host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }
}

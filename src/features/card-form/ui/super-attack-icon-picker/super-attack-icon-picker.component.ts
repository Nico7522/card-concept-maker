import {
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { SUPER_ATTACK_ICONS, SuperAttackIcon } from '~/src/entities/card';

// Unique per instance: the base card and the transformed card are both on the page
let nextId = 0;

// Form control to choose a super attack logo (or none), used with formControlName
@Component({
  selector: 'app-super-attack-icon-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './super-attack-icon-picker.component.html',
  styleUrl: './super-attack-icon-picker.component.css',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SuperAttackIconPickerComponent),
      multi: true,
    },
  ],
})
export class SuperAttackIconPickerComponent implements ControlValueAccessor {
  readonly icons = SUPER_ATTACK_ICONS;
  readonly labelId = `super-attack-icon-label-${nextId++}`;

  selected = signal<SuperAttackIcon | null>(null);
  disabled = signal(false);

  #onChange: (value: SuperAttackIcon | null) => void = () => {};
  #onTouched: () => void = () => {};

  select(icon: SuperAttackIcon | null) {
    this.selected.set(icon);
    this.#onChange(icon);
    this.#onTouched();
  }

  writeValue(value: SuperAttackIcon | null): void {
    this.selected.set(value ?? null);
  }

  registerOnChange(fn: (value: SuperAttackIcon | null) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}

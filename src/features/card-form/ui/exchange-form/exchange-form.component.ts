import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
} from '@angular/core';
import {
  ControlContainer,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NgOptionComponent, NgSelectComponent } from '@ng-select/ng-select';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ErrorComponent } from '~/src/shared/ui';
import { ExchangeFormGroup } from '../../model/exchange-form-group-interface';
import {
  exchangeConditionRequired,
  exchangeEffectRequired,
} from '../../model/validators';
import { SKILL_TEXT_MAX_LENGTH } from '../../lib/skill-text-max-length';

/**
 * Reversible exchange of the first form: its condition and effect, which are
 * added to the passive skill when the card is displayed. Only on the first
 * form: the 2nd form of an exchange cannot have one.
 */
@Component({
  selector: 'app-exchange-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NgSelectComponent,
    NgOptionComponent,
    ErrorComponent,
  ],
  templateUrl: './exchange-form.component.html',
  styleUrl: './exchange-form.component.css',
  viewProviders: [
    {
      provide: ControlContainer,
      useFactory: () => inject(ControlContainer, { skipSelf: true }),
    },
  ],
})
export class ExchangeFormComponent implements OnDestroy, OnInit {
  readonly #parentContainer = inject(ControlContainer);
  readonly #destroyRef = inject(DestroyRef);

  controlKey = input.required<string>();
  label = input.required<string>();
  // Why the card cannot have an exchange, null when it can
  unavailableReason = input<string | null>(null);
  exchangeChanged = output<boolean>();

  readonly textMaxLength = SKILL_TEXT_MAX_LENGTH;

  get parentFormGroup(): FormGroup {
    return this.#parentContainer.control as FormGroup;
  }

  get exchangeForm(): FormGroup<ExchangeFormGroup> {
    return this.parentFormGroup.get(
      this.controlKey(),
    ) as FormGroup<ExchangeFormGroup>;
  }

  get hasExchange(): boolean {
    return this.exchangeForm.controls.hasExchange.value;
  }

  ngOnInit(): void {
    this.parentFormGroup.addControl(
      this.controlKey(),
      new FormGroup<ExchangeFormGroup>(
        {
          hasExchange: new FormControl(false, {
            nonNullable: true,
            validators: [Validators.required],
          }),
          exchangeCondition: new FormControl('', {
            nonNullable: true,
          }),
          exchangeEffect: new FormControl('', {
            nonNullable: true,
          }),
        },
        {
          validators: [exchangeConditionRequired, exchangeEffectRequired],
        },
      ),
    );

    this.exchangeForm.controls.hasExchange.valueChanges
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((value) => this.exchangeChanged.emit(value));
  }

  ngOnDestroy(): void {
    this.parentFormGroup.removeControl(this.controlKey());
  }
}

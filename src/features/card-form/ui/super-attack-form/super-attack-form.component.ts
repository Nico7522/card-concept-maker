import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  OnDestroy,
  OnInit,
} from '@angular/core';
import {
  ControlContainer,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { NgOptionComponent, NgSelectComponent } from '@ng-select/ng-select';
import { SuperAttackIcon } from '~/src/entities/card';
import { ErrorComponent } from '~/src/shared/ui';
import { SuperAttackFormGroup } from '../../model/super-attack-form-group-interface';
import {
  exSuperAttackConditionRequired,
  exSuperAttackEffectRequired,
  ultraSuperAttackRequired,
} from '../../model/validators';
import { SuperAttackIconPickerComponent } from '../super-attack-icon-picker/super-attack-icon-picker.component';

@Component({
  selector: 'app-super-attack-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ErrorComponent,
    ReactiveFormsModule,
    NgSelectComponent,
    NgOptionComponent,
    SuperAttackIconPickerComponent,
  ],
  templateUrl: './super-attack-form.component.html',
  styleUrl: './super-attack-form.component.css',
  viewProviders: [
    {
      provide: ControlContainer,
      useFactory: () => inject(ControlContainer, { skipSelf: true }),
    },
  ],
})
export class SuperAttackFormComponent implements OnInit, OnDestroy {
  readonly #parentContainer = inject(ControlContainer);
  controlKey = input.required<string>();
  label = input.required<string>();
  isLegendaryCharacter = input.required<boolean>();
  // False on the 2nd form of a standby skill: its super attacks are optional
  isRequired = input(true);
  get parentFormGroup(): FormGroup {
    return this.#parentContainer.control as FormGroup;
  }

  get superAttackForm(): FormGroup<SuperAttackFormGroup> {
    return this.parentFormGroup.get(
      this.controlKey(),
    ) as FormGroup<SuperAttackFormGroup>;
  }

  ngOnDestroy(): void {
    this.parentFormGroup.removeControl(this.controlKey());
  }
  ngOnInit(): void {
    this.parentFormGroup.addControl(
      this.controlKey(),
      new FormGroup<SuperAttackFormGroup>(
        {
          superAttackName: new FormControl('', {
            nonNullable: true,
          }),
          superAttackEffect: new FormControl('', {
            nonNullable: true,
            validators: this.isRequired() ? [Validators.required] : [],
          }),
          superAttackIcon: new FormControl<SuperAttackIcon | null>(null),
          ultraSuperAttackName: new FormControl('', {
            nonNullable: true,
          }),
          ultraSuperAttackEffect: new FormControl('', {
            nonNullable: true,
          }),
          ultraSuperAttackIcon: new FormControl<SuperAttackIcon | null>(null),
          hasExSuperAttack: new FormControl(false, {
            nonNullable: true,
          }),
          exSuperAttackName: new FormControl('', {
            nonNullable: true,
          }),
          exSuperAttackCondition: new FormControl('', {
            nonNullable: true,
          }),
          exSuperAttackEffect: new FormControl('', {
            nonNullable: true,
          }),
          exSuperAttackIcon: new FormControl<SuperAttackIcon | null>(null),
        },
        {
          validators: [
            ...(this.isRequired() ? [ultraSuperAttackRequired] : []),
            exSuperAttackConditionRequired,
            exSuperAttackEffectRequired,
          ],
        },
      ),
    );
  }
}

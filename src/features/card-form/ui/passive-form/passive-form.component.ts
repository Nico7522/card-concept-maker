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
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  NgOption,
  NgOptionComponent,
  NgSelectComponent,
} from '@ng-select/ng-select';
import { NgIcon } from '@ng-icons/core';
import {
  EffectFormGroup,
  PassiveFormGroup,
  PassivePartFormGroup,
} from '../../model/passive-form-group-interface';
import {
  createEffectFormGroup,
  NO_EFFECT_LOGO,
} from '../../lib/create-effect-form-group';
import { ErrorComponent } from '~/src/shared/ui';
import { GameDataService } from '~/src/shared/api';

@Component({
  selector: 'app-passive-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NgSelectComponent,
    NgOptionComponent,
    ErrorComponent,
    NgIcon,
  ],
  templateUrl: './passive-form.component.html',
  styleUrl: './passive-form.component.css',
  viewProviders: [
    {
      provide: ControlContainer,
      useFactory: () => inject(ControlContainer, { skipSelf: true }),
    },
  ],
})
export class PassiveFormComponent implements OnInit, OnDestroy {
  readonly #parentContainer = inject(ControlContainer);
  readonly #gameDataService = inject(GameDataService);
  controlKey = input.required<string>();
  label = input.required<string>();
  passiveConditionActivation = this.#gameDataService.passiveConditionActivation;
  effectDuration = this.#gameDataService.effectDuration;
  get parentFormGroup(): FormGroup {
    return this.#parentContainer.control as FormGroup;
  }
  ngOnInit(): void {
    this.parentFormGroup.addControl(
      this.controlKey(),
      new FormGroup<PassiveFormGroup>({
        passiveName: new FormControl('', {
          nonNullable: true,
        }),
        passivePart: new FormArray([
          new FormGroup<PassivePartFormGroup>({
            passiveConditionActivation: new FormControl(1, {
              nonNullable: true,
              validators: [Validators.required],
            }),
            customPassiveConditionActivation: new FormControl('', {
              nonNullable: true,
            }),
            effect: new FormArray([
              createEffectFormGroup(),
            ]),
          }),
        ]),
      }),
    );
  }

  ngOnDestroy(): void {
    this.parentFormGroup.removeControl(this.controlKey());
  }

  get passiveParts(): FormArray {
    const formGroup = this.parentFormGroup.get(this.controlKey()) as FormArray;
    return formGroup.get('passivePart') as FormArray;
  }

  getPassiveEffects(index: number): FormArray {
    return this.passiveParts.controls[index].get('effect') as FormArray;
  }

  // Enable or disable the custom condition activation input
  onOptionChange(event: string, index: number) {
    const control = this.passiveParts.controls[index];
    if (event === 'custom') {
      control.get('customPassiveConditionActivation')?.enable();
    } else {
      control.get('customPassiveConditionActivation')?.disable();
    }
  }

  // Check if the custom condition is selected
  isCustomConditionSelected(index: number): boolean {
    const control = this.passiveParts.at(index);
    return control.get('passiveConditionActivation')?.value === 'custom';
  }

  readonly noEffectLogo = NO_EFFECT_LOGO;

  getFirstLogo(index: number, index2: number): number {
    return this.getPassiveEffects(index).at(index2).get('effectDuration')?.value;
  }

  // The second logo needs a first one, and can't be the same logo twice
  onFirstLogoChange(index: number, index2: number) {
    const effect = this.getPassiveEffects(index).at(index2);
    const firstLogo = effect.get('effectDuration')?.value;
    const secondLogo = effect.get('secondEffectDuration');
    if (firstLogo === NO_EFFECT_LOGO || secondLogo?.value === firstLogo) {
      secondLogo?.setValue(NO_EFFECT_LOGO);
    }
  }

  // Remove a passive effect
  removePassiveEffect(index: number, index2: number) {
    this.getPassiveEffects(index).removeAt(index2);
  }

  // Add a passive effect
  addPassiveEffect(index: number) {
    this.getPassiveEffects(index).push(
      createEffectFormGroup(),
    );
  }

  // Remove a passive part
  removePassivePart(index: number) {
    this.passiveParts.removeAt(index);
  }

  // Add a passive part
  addPassivePart() {
    this.passiveParts.push(
      new FormGroup({
        passiveConditionActivation: new FormControl(1, {
          nonNullable: true,
          validators: [Validators.required],
        }),
        customPassiveConditionActivation: new FormControl(''),
        effect: new FormArray([
          createEffectFormGroup(),
        ]),
      }),
    );
  }
}

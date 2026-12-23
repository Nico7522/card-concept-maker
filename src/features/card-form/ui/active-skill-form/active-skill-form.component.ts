import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  model,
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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';

import { ErrorComponent } from '~/src/shared/ui';
import { ActiveSkillFormGroup } from '../../model/active-skill-form-group-interface';
import {
  activeSkillConditionRequired,
  activeSkillEffectRequired,
  activeSkillNameRequired,
} from '../../model/validators';

@Component({
  selector: 'app-active-skill-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NgSelectComponent,
    NgOptionComponent,
    ErrorComponent,
  ],
  templateUrl: './active-skill-form.component.html',
  styleUrl: './active-skill-form.component.css',
  viewProviders: [
    {
      provide: ControlContainer,
      useFactory: () => inject(ControlContainer, { skipSelf: true }),
    },
  ],
})
export class ActiveSkillFormComponent implements OnDestroy, OnInit {
  readonly #parentContainer = inject(ControlContainer);
  readonly #destroyRef = inject(DestroyRef);

  controlKey = input.required<string>();
  label = input.required<string>();
  allowTransformation = input<boolean>(true);
  // Why the active skill cannot transform the card, null when it can
  transformationUnavailableReason = input<string | null>(null);
  transformationChanged = output<boolean>();

  get activeSkill() {
    return this.parentFormGroup.get('activeSkill')?.get('hasActiveSkill')
      ?.value;
  }

  get hasTransformation() {
    return this.activeSkillForm?.get('hasTransformation')?.value ?? false;
  }

  get parentFormGroup(): FormGroup {
    return this.#parentContainer.control as FormGroup;
  }

  get activeSkillForm(): FormGroup<ActiveSkillFormGroup> {
    return this.parentFormGroup.get(
      this.controlKey(),
    ) as FormGroup<ActiveSkillFormGroup>;
  }

  ngOnDestroy(): void {
    this.parentFormGroup.removeControl(this.controlKey());
  }

  ngOnInit(): void {
    this.parentFormGroup.addControl(
      this.controlKey(),
      new FormGroup<ActiveSkillFormGroup>(
        {
          hasActiveSkill: new FormControl(false, {
            nonNullable: true,
            validators: [Validators.required],
          }),
          activeSkillName: new FormControl('', {
            nonNullable: true,
          }),
          activeSkillCondition: new FormControl('', {
            nonNullable: true,
          }),
          activeSkillEffect: new FormControl('', {
            nonNullable: true,
          }),
          hasTransformation: new FormControl(false, {
            nonNullable: true,
          }),
        },
        {
          validators: [
            activeSkillNameRequired,
            activeSkillConditionRequired,
            activeSkillEffectRequired,
          ],
        },
      ),
    );

    this.activeSkillForm
      .get('hasTransformation')
      ?.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((value) => {
        this.transformationChanged.emit(value);
      });

    // Without active skill there is no transformation: its toggle is hidden,
    // so it must not stay on (it would keep the transformed card form open)
    this.activeSkillForm
      .get('hasActiveSkill')
      ?.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((hasActiveSkill) => {
        if (!hasActiveSkill && this.hasTransformation) {
          this.activeSkillForm.controls.hasTransformation.setValue(false);
        }
      });
  }
}

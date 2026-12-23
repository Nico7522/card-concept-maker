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
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NgOptionComponent, NgSelectComponent } from '@ng-select/ng-select';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ErrorComponent } from '~/src/shared/ui';
import {
  StandbyFormCount,
  StandbyFormGroup,
} from '../../model/standby-form-group-interface';
import { FinishSkillFormGroup } from '../../model/finish-skill-form-group-interface';
import {
  finishSkillsMissing,
  standbyConditionRequired,
  standbyEffectRequired,
} from '../../model/validators';
import {
  createFinishSkillFormGroup,
  MAX_FINISH_SKILLS,
} from '../../lib/create-finish-skill-form-group';
import { FinishSkillFormComponent } from '../finish-skill-form/finish-skill-form.component';
import { SKILL_TEXT_MAX_LENGTH } from '../../lib/skill-text-max-length';

/**
 * Standby skill of the first form: number of forms of the card, condition,
 * effect and finish skills. Only on the first form: the standby forms cannot
 * have one.
 */
@Component({
  selector: 'app-standby-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NgSelectComponent,
    NgOptionComponent,
    ErrorComponent,
    FinishSkillFormComponent,
  ],
  templateUrl: './standby-form.component.html',
  styleUrl: './standby-form.component.css',
  viewProviders: [
    {
      provide: ControlContainer,
      useFactory: () => inject(ControlContainer, { skipSelf: true }),
    },
  ],
})
export class StandbyFormComponent implements OnDestroy, OnInit {
  readonly #parentContainer = inject(ControlContainer);
  readonly #destroyRef = inject(DestroyRef);

  controlKey = input.required<string>();
  label = input.required<string>();
  // Why the card cannot have a standby skill, null when it can
  unavailableReason = input<string | null>(null);
  formCountChanged = output<StandbyFormCount>();

  readonly maxFinishSkills = MAX_FINISH_SKILLS;
  readonly textMaxLength = SKILL_TEXT_MAX_LENGTH;

  get parentFormGroup(): FormGroup {
    return this.#parentContainer.control as FormGroup;
  }

  get standbyForm(): FormGroup<StandbyFormGroup> {
    return this.parentFormGroup.get(
      this.controlKey(),
    ) as FormGroup<StandbyFormGroup>;
  }

  get hasStandby(): boolean {
    return this.standbyForm.controls.formCount.value > 1;
  }

  get finishSkills(): FormArray<FormGroup<FinishSkillFormGroup>> {
    return this.standbyForm.controls.finishSkills;
  }

  ngOnInit(): void {
    this.parentFormGroup.addControl(
      this.controlKey(),
      new FormGroup<StandbyFormGroup>(
        {
          formCount: new FormControl<StandbyFormCount>(1, {
            nonNullable: true,
            validators: [Validators.required],
          }),
          standbyCondition: new FormControl('', {
            nonNullable: true,
          }),
          standbyEffect: new FormControl('', {
            nonNullable: true,
          }),
          finishSkills: new FormArray<FormGroup<FinishSkillFormGroup>>([]),
        },
        {
          validators: [
            standbyConditionRequired,
            standbyEffectRequired,
            finishSkillsMissing,
          ],
        },
      ),
    );

    this.#updateFinishSkills(this.standbyForm.controls.formCount.value);
    this.standbyForm.controls.formCount.valueChanges
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((value) => {
        this.#updateFinishSkills(value);
        this.formCountChanged.emit(value);
      });
  }

  ngOnDestroy(): void {
    this.parentFormGroup.removeControl(this.controlKey());
  }

  // With 3 forms, the 2nd finish skill is the one leading to the 3rd form
  getFinishSkillTitle(index: number): string {
    const title = `Finish Skill #${index + 1}`;
    return this.standbyForm.controls.formCount.value === 3 && index === 1
      ? `${title} (leads to the 3rd form)`
      : title;
  }

  addFinishSkill() {
    if (this.finishSkills.length >= MAX_FINISH_SKILLS) return;
    this.finishSkills.push(createFinishSkillFormGroup());
  }

  removeFinishSkill(index: number) {
    this.finishSkills.removeAt(index);
    // The "2 finish skills needed" message must show without another change
    this.finishSkills.markAsDirty();
  }

  /**
   * Without standby skill the finish skills are disabled: they don't block the
   * submit and are kept if the standby skill is chosen again. With one, the
   * first finish skill is there from the start.
   */
  #updateFinishSkills(formCount: StandbyFormCount) {
    if (formCount === 1) {
      this.finishSkills.disable();
      return;
    }
    this.finishSkills.enable();
    if (this.finishSkills.length === 0) {
      this.finishSkills.push(createFinishSkillFormGroup());
    }
  }
}

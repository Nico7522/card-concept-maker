import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { FinishSkill } from '../../../model/standby-type';
import { FinishSkillFrameComponent } from '../../finish-skill-frame/finish-skill-frame.component';

/**
 * Finish skills of a standby skill, opened with the Details button of the
 * standby skill row. Same window as the passive details, lower and centered.
 */
@Component({
  selector: 'app-finish-skills-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FinishSkillFrameComponent],
  templateUrl: './finish-skills-modal.component.html',
  styleUrl: './finish-skills-modal.component.css',
})
export class FinishSkillsModalComponent {
  finishSkills = input.required<FinishSkill[]>();
  close = output();

  onClose() {
    this.close.emit();
  }
}

import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ActiveSkill } from '../../model/character-type';
import { ActiveSkillDetailsComponent } from './active-skill-details/active-skill-details.component';
import { DetailsToggleDirective } from '../details-toggle.directive';

@Component({
  selector: 'app-card-passive-part',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ActiveSkillDetailsComponent, DetailsToggleDirective],
  templateUrl: './card-passive-part.component.html',
  styleUrl: './card-passive-part.component.css',
})
export class CardPassivePartComponent {
  isAmodalOpen = input.required<boolean>();
  passiveName = input<string>();
  activeSkill = input<ActiveSkill>();
  openPassiveDetailsModal = output<void>();

  showFullPassiveDetails() {
    this.openPassiveDetailsModal.emit();
  }
}

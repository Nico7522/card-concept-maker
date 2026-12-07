import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { Character } from '../../model/character-type';
import { SuperAttack } from '../../model/super-attack-type';
import {
  SuperAttackFrameComponent,
  SuperAttackFrameLabel,
} from '../super-attack-frame/super-attack-frame.component';

@Component({
  selector: 'app-super-attack-details-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SuperAttackFrameComponent],
  templateUrl: './super-attack-details-modal.component.html',
  styleUrl: './super-attack-details-modal.component.css',
})
export class SuperAttackDetailsModalComponent {
  characterInfo = input.required<Character>();
  superAttackInfo = input.required<SuperAttack>();

  isLegendaryCharacter = computed(
    () => !!this.characterInfo()?.isLegendaryCharacter,
  );

  readonly ultraLabel: SuperAttackFrameLabel = {
    src: './ultra_super_attack.png',
    alt: 'Ultra Super Attack',
    width: 168,
    height: 30,
  };

  // Cards without an EX super attack (and older cards) have no EX effect
  hasExSuperAttack = computed(
    () => !!this.superAttackInfo()?.exSuperAttackEffect,
  );

  readonly exLabel: SuperAttackFrameLabel = {
    src: './ex_super_attack.png',
    alt: 'EX Super Attack',
    width: 152,
    height: 30,
  };
  close = output();
  onClose() {
    this.close.emit();
  }
}

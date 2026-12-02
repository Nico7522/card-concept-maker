import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { buildCardTiles, Card, CardRowComponent } from '~/src/entities/card';
import { environment } from '~/src/environments/environment';

@Component({
  selector: 'app-my-cards',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterModule, CardRowComponent],
  templateUrl: './my-cards.component.html',
})
export class MyCardsComponent {
  // Bound from the route resolver (withComponentInputBinding)
  readonly cards = input.required<Card[]>();

  readonly tiles = computed(() =>
    buildCardTiles(this.cards(), environment.apiUrl),
  );
}

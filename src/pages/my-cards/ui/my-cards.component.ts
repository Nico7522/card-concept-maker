import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { map } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { buildCardTiles, Card, CardRowComponent } from '~/src/entities/card';
import { environment } from '~/src/environments/environment';

@Component({
  selector: 'app-my-cards',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, RouterModule, CardRowComponent],
  templateUrl: './my-cards.component.html',
})
export class MyCardsComponent {
  readonly #activatedRoute = inject(ActivatedRoute);

  tiles$ = this.#activatedRoute.data.pipe(
    map((data) => buildCardTiles(data['cards'] as Card[], environment.apiUrl)),
  );
}

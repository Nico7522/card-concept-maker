import {
  inject,
  Injectable,
  Injector,
  runInInjectionContext,
} from '@angular/core';
import {
  doc,
  Firestore,
  getDoc,
  serverTimestamp,
  setDoc,
} from '@angular/fire/firestore';
import { from, map, Observable, of, throwError } from 'rxjs';
import { AuthService } from '~/src/shared/api';
import { RatingStars } from '../model/rating';

/**
 * Ratings of the site: one per account, final. Each rating is a document
 * ratings/{uid}, read only from the Firebase console (the security rules only
 * let users check whether they already rated).
 */
@Injectable({
  providedIn: 'root',
})
export class RatingApiService {
  readonly #injector = inject(Injector);
  readonly #firestore = inject(Firestore);
  readonly #authService = inject(AuthService);

  /** Saves the signed-in user's rating, with an optional message */
  sendRating(rating: RatingStars, message: string): Observable<void> {
    const uid = this.#authService.user()?.uid;
    if (!uid) {
      return throwError(() => new Error('Sign in to rate the site'));
    }

    const trimmedMessage = message.trim();
    return from(
      runInInjectionContext(this.#injector, () =>
        setDoc(doc(this.#firestore, 'ratings', uid), {
          userId: uid,
          rating,
          // Only set when written: Firestore rejects undefined values
          ...(trimmedMessage && { message: trimmedMessage }),
          createdAt: serverTimestamp(),
        }),
      ),
    );
  }

  /** Whether the user already rated the site (false when nobody is signed in) */
  hasRated(uid: string | null): Observable<boolean> {
    if (!uid) return of(false);

    return from(
      runInInjectionContext(this.#injector, () =>
        getDoc(doc(this.#firestore, 'ratings', uid)),
      ),
    ).pipe(map((snapshot) => snapshot.exists()));
  }
}

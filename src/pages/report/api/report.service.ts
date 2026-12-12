import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { switchMap } from 'rxjs';
import { environment } from '~/src/environments/environment';
import { AuthService } from '~/src/shared/api';
import { Email } from '../models/email-interfaces';

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  readonly #http = inject(HttpClient);
  readonly #authService = inject(AuthService);

  /**
   * Sends the message. When a user is signed in, their Firebase ID token is
   * sent too: the API takes the reply address from it (the email of the
   * Google account), so it can't be forged. Without an account, the message is
   * sent without a reply address.
   */
  report(email: Email) {
    return this.#authService.getIdToken().pipe(
      switchMap((token) =>
        this.#http.post(`${environment.apiUrl}/send-email`, email, {
          headers: token
            ? new HttpHeaders({ Authorization: `Bearer ${token}` })
            : new HttpHeaders(),
        }),
      ),
    );
  }
}

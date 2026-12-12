import {
  ApplicationConfig,
  effect,
  EnvironmentInjector,
  inject,
  isDevMode,
  provideAppInitializer,
  provideZoneChangeDetection,
  untracked,
} from '@angular/core';
import { AnalyticsConsentService } from '../features/analytics-consent';
import {
  provideRouter,
  RedirectCommand,
  Router,
  withComponentInputBinding,
  withNavigationErrorHandler,
} from '@angular/router';
import { routes } from './app.routes';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { ErrorToastService } from '../shared/api/error-toast-service/error-toast.service';
import { provideHttpClient } from '@angular/common/http';
import {
  provideAnalytics,
  getAnalytics,
  ScreenTrackingService,
  UserTrackingService,
  Analytics,
} from '@angular/fire/analytics';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    // Analytics only runs in production, and only once the visitor accepted
    // it (consent banner). With provideAnalytics, Analytics and the tracking
    // services are not started until they are injected: nothing is measured
    // and no cookie is set before that.
    provideAppInitializer(() => {
      if (isDevMode()) return;
      const injector = inject(EnvironmentInjector);
      const consent = inject(AnalyticsConsentService);
      effect(
        () => {
          if (consent.choice() !== 'granted') return;
          untracked(() => {
            injector.get(Analytics);
            injector.get(ScreenTrackingService);
            injector.get(UserTrackingService);
          });
        },
        { injector },
      );
    }),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withNavigationErrorHandler((error) => {
        const router = inject(Router);
        const errorToastService = inject(ErrorToastService);
        errorToastService.showToast(
          error?.error?.message ?? 'An error occurred, try later',
        );
        return new RedirectCommand(router.parseUrl('/'));
      }),
    ),
    provideFirebaseApp(() => initializeApp(environment)),
    provideFirestore(() => getFirestore()),
    provideAuth(() => getAuth()),
    provideAnalytics(() => getAnalytics()),
    provideHttpClient(),
    ScreenTrackingService,
    UserTrackingService,
  ],
};

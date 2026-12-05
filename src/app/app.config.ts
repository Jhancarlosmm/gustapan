import { registerLocaleData } from '@angular/common';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { CORE_HTTP_PROVIDERS } from './core/http/core-http.providers';
import localeEs from '@angular/common/locales/es';

registerLocaleData(localeEs);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    CORE_HTTP_PROVIDERS,
    { provide: LOCALE_ID, useValue: 'es' },
    provideRouter(routes),
    provideClientHydration(),
  ],
};

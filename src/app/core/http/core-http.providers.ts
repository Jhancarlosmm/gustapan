import { EnvironmentProviders } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';

export const CORE_HTTP_PROVIDERS: EnvironmentProviders = provideHttpClient(withFetch());

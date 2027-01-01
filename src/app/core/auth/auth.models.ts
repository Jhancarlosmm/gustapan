export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
}

export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
}

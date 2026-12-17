export type UserRole = 'CUSTOMER' | 'VENDOR' | 'ADMIN';

export interface AuthUser {
  /** Missing in sessions stored before Phase 2. */
  id?: number;
  email: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: 'CUSTOMER' | 'VENDOR';
  businessName?: string;
}

export interface AuthResponse {
  token: string;
  userId: number;
  email: string;
  role: UserRole;
}

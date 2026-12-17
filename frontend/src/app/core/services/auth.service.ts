import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  AuthUser,
  LoginRequest,
  RegisterRequest,
  UserRole
} from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'ecommerce_access_token';
  private readonly userKey = 'ecommerce_auth_user';
  private readonly userSubject = new BehaviorSubject<AuthUser | null>(this.readStoredUser());

  readonly currentUser$ = this.userSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, request).pipe(
      tap((response) => this.saveSession(response))
    );
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/register`, request);
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this.userSubject.next(null);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getCurrentUser(): AuthUser | null {
    return this.userSubject.value;
  }

  isAuthenticated(): boolean {
    return !!this.getToken() && !!this.userSubject.value;
  }

  hasRole(role: UserRole): boolean {
    return this.userSubject.value?.role === role;
  }

  private saveSession(response: AuthResponse): void {
    const user: AuthUser = {
      id: response.userId,
      email: response.email,
      role: this.normaliseRole(response.role)
    };

    localStorage.setItem(this.tokenKey, response.token);
    localStorage.setItem(this.userKey, JSON.stringify(user));
    this.userSubject.next(user);
  }

  private readStoredUser(): AuthUser | null {
    const token = localStorage.getItem(this.tokenKey);
    const storedUser = localStorage.getItem(this.userKey);

    if (!token || !storedUser) {
      return null;
    }

    try {
      const parsed = JSON.parse(storedUser) as { id?: number; email?: string; role?: string };
      if (!parsed.email || !parsed.role) {
        return null;
      }
      return {
        id: parsed.id,
        email: parsed.email,
        role: this.normaliseRole(parsed.role)
      };
    } catch {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.userKey);
      return null;
    }
  }

  private normaliseRole(role: string): UserRole {
    const value = role.replace(/^ROLE_/, '').toUpperCase();
    if (value === 'ADMIN' || value === 'VENDOR') {
      return value;
    }
    return 'CUSTOMER';
  }
}

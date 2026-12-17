import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { UserRole } from '../models/auth.model';

export const roleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const allowedRoles = (route.data['roles'] ?? []) as UserRole[];
  const user = authService.getCurrentUser();

  if (user && allowedRoles.includes(user.role)) {
    return true;
  }

  inject(ToastService).show('Your account does not have access to that page.', 'error');
  return router.createUrlTree(['/products']);
};

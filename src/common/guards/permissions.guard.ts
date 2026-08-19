import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  PERMISSIONS_KEY,
  PermissionRequirement,
} from '../decorators/permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions =
      this.reflector.getAllAndOverride<PermissionRequirement[]>(
        PERMISSIONS_KEY,
        [context.getHandler(), context.getClass()],
      );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();

    if (!user) {
      throw new ForbiddenException('User context is missing');
    }

    // Super Admin bypasses granular capability restrictions
    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    // Validate permissions array on user profile or assigned role
    const userPermissions = user.permissions || {};

    const hasPermission = requiredPermissions.every((req) => {
      const moduleActions = userPermissions[req.module] || [];
      return moduleActions.includes(req.action);
    });

    if (!hasPermission) {
      throw new ForbiddenException(
        'Permission denied for requested resource action',
      );
    }

    return true;
  }
}

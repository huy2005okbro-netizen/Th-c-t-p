import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from './auth.service';
import { PUBLIC_ROUTE, REQUIRED_ROLES } from './auth.decorators';
import { AuthError } from './auth.error';
import type { AppRole, AuthRequest } from './auth.types';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext) {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, targets)) return true;
    const request = context.switchToHttp().getRequest<AuthRequest>();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method ?? '')) this.auth.validateMutation(request);
    request.identity = await this.auth.authenticate(request);
    const roles = this.reflector.getAllAndOverride<AppRole[]>(REQUIRED_ROLES, targets) ?? [];
    if (roles.length && !request.identity.account.roles.some((role) => roles.includes(role.code))) {
      throw new AuthError(403, 'FORBIDDEN', 'Bạn không có quyền truy cập chức năng này.');
    }
    return true;
  }
}

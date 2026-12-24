import { SetMetadata } from '@nestjs/common';
import type { AppRole } from './auth.types';

export const PUBLIC_ROUTE = 'nutrinest:public';
export const REQUIRED_ROLES = 'nutrinest:roles';
export const Public = () => SetMetadata(PUBLIC_ROUTE, true);
export const Roles = (...roles: AppRole[]) => SetMetadata(REQUIRED_ROLES, roles);

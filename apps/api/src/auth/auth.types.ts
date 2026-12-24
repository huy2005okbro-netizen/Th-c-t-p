import type { IncomingMessage } from 'node:http';
import type { RoleCode } from '../generated/prisma/client';

export const ROLE_MAP = {
  SYSTEM_ADMIN: 'ADMIN', SCHOOL_ADMIN: 'PRINCIPAL', NUTRITIONIST: 'NUTRITIONIST',
  KITCHEN_STAFF: 'KITCHEN', TEACHER: 'TEACHER', PARENT: 'PARENT',
} as const satisfies Record<RoleCode, string>;
export type AppRole = typeof ROLE_MAP[RoleCode];
export const SESSION_COOKIE = 'nutrinest_session';
export type Account = {
  id: string; email: string; username: string | null; fullName: string;
  schoolId: string | null; roles: { code: AppRole; name: string }[];
};
export type Identity = { account: Account; sessionId: string; expiresAt: string };
export interface AuthRequest extends IncomingMessage { identity?: Identity }

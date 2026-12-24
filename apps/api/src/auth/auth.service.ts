import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import type { ServerResponse } from 'node:http';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { AuthError } from './auth.error';
import { ROLE_MAP, SESSION_COOKIE, type Account, type AuthRequest } from './auth.types';
import { verifyPassword } from './password';

const userSelect = {
  id: true, email: true, username: true, fullName: true, schoolId: true, passwordHash: true,
  isActive: true, deactivatedAt: true, school: { select: { isActive: true } },
  roles: { select: { role: { select: { code: true, name: true } } } },
} satisfies Prisma.UserSelect;
type LoginUser = Prisma.UserGetPayload<{ select: typeof userSelect }>;
const unauthorized = () => new AuthError(401, 'UNAUTHENTICATED', 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.');
const credentialsError = () => new AuthError(401, 'INVALID_CREDENTIALS', 'Email hoặc tên đăng nhập và mật khẩu không đúng.');
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  private readonly attempts = new Map<string, { count: number; until: number }>();
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) {}

  private account(user: LoginUser): Account {
    return { id: user.id, email: user.email, username: user.username, fullName: user.fullName,
      schoolId: user.schoolId, roles: user.roles.map(({ role }) => ({ code: ROLE_MAP[role.code], name: role.name })) };
  }

  private ensureActive(user: LoginUser) {
    if (!user.isActive || user.deactivatedAt || user.school?.isActive === false) {
      throw new AuthError(423, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa hoặc ngừng hoạt động. Vui lòng liên hệ quản trị viên.');
    }
    if (!user.roles.length) throw new AuthError(403, 'NO_ROLE', 'Tài khoản chưa được cấp vai trò. Vui lòng liên hệ quản trị viên.');
  }

  private limit(key: string, maximum: number) {
    const now = Date.now();
    for (const [name, value] of this.attempts) if (value.until <= now) this.attempts.delete(name);
    // Giới hạn cả kích thước bộ nhớ khi có nhiều định danh ngẫu nhiên.
    if (this.attempts.size >= 10000 && !this.attempts.has(key)) {
      throw new AuthError(429, 'RATE_LIMITED', 'Có quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau 10 phút.');
    }
    const value = this.attempts.get(key) ?? { count: 0, until: now + 10 * 60 * 1000 };
    if (value.count >= maximum) throw new AuthError(429, 'RATE_LIMITED', 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 10 phút.');
    value.count += 1;
    this.attempts.set(key, value);
  }

  validateMutation(request: AuthRequest) {
    const origin = request.headers.origin;
    if (typeof origin !== 'string' || !this.config.getOrThrow<string[]>('CORS_ORIGINS').includes(origin) ||
      request.headers['x-nutrinest-request'] !== '1') {
      throw new AuthError(403, 'INVALID_ORIGIN', 'Nguồn yêu cầu không hợp lệ. Vui lòng thao tác từ Web NutriNest.');
    }
    if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      throw new AuthError(415, 'JSON_REQUIRED', 'Yêu cầu phải dùng dữ liệu JSON.');
    }
  }

  token(request: AuthRequest) {
    const values = (request.headers.cookie ?? '').split(';').map((part) => part.trim());
    const matches = values.filter((part) => part.startsWith(`${SESSION_COOKIE}=`));
    if (matches.length !== 1) return null;
    const token = matches[0].slice(SESSION_COOKIE.length + 1);
    return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
  }

  setCookie(response: ServerResponse, token: string, expiresAt: Date) {
    const secure = this.config.getOrThrow<boolean>('AUTH_COOKIE_SECURE');
    response.setHeader('Set-Cookie', `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Expires=${expiresAt.toUTCString()}${secure ? '; Secure' : ''}`);
    response.setHeader('Cache-Control', 'no-store');
  }

  async login(body: unknown, request: AuthRequest, response: ServerResponse) {
    this.validateMutation(request);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AuthError(400, 'INVALID_INPUT', 'Vui lòng nhập email hoặc tên đăng nhập và mật khẩu.');
    const value = body as Record<string, unknown>;
    if (Object.keys(value).some((key) => !['identifier', 'password'].includes(key)) ||
      typeof value.identifier !== 'string' || !value.identifier.trim() || value.identifier.trim().length > 254 ||
      typeof value.password !== 'string' || !value.password || Buffer.byteLength(value.password) > 1024) {
      throw new AuthError(400, 'INVALID_INPUT', 'Vui lòng nhập email hoặc tên đăng nhập (tối đa 254 ký tự) và mật khẩu hợp lệ.');
    }
    const identifier = value.identifier.trim().toLowerCase();
    const key = `account:${hashToken(identifier)}`;
    // Không tin X-Forwarded-For do client tự gửi. Web proxy dùng chung một ngân sách peer.
    this.limit(`peer:${request.socket.remoteAddress ?? 'unknown'}`, 120);
    this.limit(key, 10);
    const user = await this.prisma.user.findFirst({ where: { OR: [
      { email: { equals: identifier, mode: 'insensitive' } }, { username: identifier },
    ] }, select: userSelect });
    if (!await verifyPassword(value.password, user?.passwordHash) || !user) throw credentialsError();
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + this.config.getOrThrow<number>('AUTH_SESSION_HOURS') * 3600000);
    const account = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id}::uuid FOR UPDATE`;
      const current = await tx.user.findUnique({ where: { id: user.id }, select: userSelect });
      if (!current || current.passwordHash !== user.passwordHash) throw credentialsError();
      this.ensureActive(current);
      // Đăng nhập lại không giữ phiên cũ của cùng trình duyệt (chống session fixation).
      const previous = this.token(request);
      if (previous) await tx.userSession.updateMany({ where: { tokenHash: hashToken(previous), revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.userSession.create({ data: { userId: current.id, tokenHash: hashToken(token), expiresAt } });
      return this.account(current);
    });
    this.attempts.delete(key);
    this.setCookie(response, token, expiresAt);
    return { account, expiresAt: expiresAt.toISOString() };
  }

  async authenticate(request: AuthRequest) {
    const token = this.token(request);
    if (!token) throw unauthorized();
    const session = await this.prisma.userSession.findUnique({ where: { tokenHash: hashToken(token) },
      select: { id: true, revokedAt: true, expiresAt: true, user: { select: userSelect } } });
    if (!session || session.revokedAt || session.expiresAt.getTime() <= Date.now()) throw unauthorized();
    if (!session.user.isActive || session.user.deactivatedAt || session.user.school?.isActive === false || !session.user.roles.length) {
      await this.prisma.userSession.updateMany({ where: { userId: session.user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    }
    this.ensureActive(session.user);
    return { account: this.account(session.user), sessionId: session.id, expiresAt: session.expiresAt.toISOString() };
  }

  async logout(request: AuthRequest, response: ServerResponse) {
    this.validateMutation(request);
    const token = this.token(request);
    if (token) await this.prisma.userSession.updateMany({ where: { tokenHash: hashToken(token), revokedAt: null }, data: { revokedAt: new Date() } });
    this.setCookie(response, '', new Date(0));
    return { message: 'Đã đăng xuất an toàn.' };
  }
}

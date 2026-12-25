import { Controller, Get, Header, Req } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { Roles } from './auth.decorators';
import { ROLE_MAP, type AuthRequest } from './auth.types';

@Controller('accounts')
export class AccountsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Roles('ADMIN')
  @Header('Cache-Control', 'no-store')
  async list(@Req() request: AuthRequest) {
    const { schoolId } = request.identity!.account;
    const users = await this.prisma.user.findMany({ where: schoolId ? { schoolId } : {}, take: 50, orderBy: { email: 'asc' }, select: {
      id: true, fullName: true, email: true, username: true, isActive: true,
      roles: { select: { role: { select: { code: true, name: true } } } },
    } });
    return { accounts: users.map((user) => ({ ...user, roles: user.roles.map(({ role }) => ({ code: ROLE_MAP[role.code], name: role.name })) })) };
  }
}

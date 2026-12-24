import { Controller, Get, Header } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { Public } from '../auth/auth.decorators';

@Controller('roles')
export class RolesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Public()
  @Header('Cache-Control', 'no-store')
  getRoles() {
    return this.prisma.role.findMany({
      select: { code: true, name: true, description: true },
      orderBy: { code: 'asc' },
    });
  }
}

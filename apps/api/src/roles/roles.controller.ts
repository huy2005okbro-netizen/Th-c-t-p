import { Controller, Get, Header } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Controller('roles')
export class RolesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  getRoles() {
    return this.prisma.role.findMany({
      select: { code: true, name: true, description: true },
      orderBy: { code: 'asc' },
    });
  }
}

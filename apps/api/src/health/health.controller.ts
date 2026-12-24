import { Controller, Get, Header, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { Public } from '../auth/auth.decorators';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  private async databaseStatus() {
    try {
      return await this.prisma.checkConnection();
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        database: { status: 'down', provider: 'postgresql' },
        message: 'Chưa kết nối được cơ sở dữ liệu.',
      });
    }
  }

  @Get()
  @Public()
  @Header('Cache-Control', 'no-store')
  async getHealth() {
    const database = await this.databaseStatus();
    return {
      status: 'ok',
      service: 'nutrinest-api',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      database,
    };
  }

  @Get('database')
  @Public()
  @Header('Cache-Control', 'no-store')
  async getDatabaseHealth() {
    return { status: 'ok', database: await this.databaseStatus(), timestamp: new Date().toISOString() };
  }
}

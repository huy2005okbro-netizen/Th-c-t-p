import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnvironment } from './config';
import { HealthController } from './health/health.controller';
import { DatabaseModule } from './database/database.module';
import { RolesController } from './roles/roles.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }), DatabaseModule],
  controllers: [HealthController, RolesController],
})
export class AppModule {}

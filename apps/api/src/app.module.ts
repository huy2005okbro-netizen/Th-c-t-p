import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnvironment } from './config';
import { HealthController } from './health/health.controller';
import { DatabaseModule } from './database/database.module';
import { RolesController } from './roles/roles.controller';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }), DatabaseModule, AuthModule],
  controllers: [HealthController, RolesController],
})
export class AppModule {}

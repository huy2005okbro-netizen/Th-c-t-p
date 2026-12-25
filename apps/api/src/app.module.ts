import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnvironment } from './config';
import { HealthController } from './health/health.controller';
import { DatabaseModule } from './database/database.module';
import { RolesController } from './roles/roles.controller';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ProfilesController } from './profiles/profiles.controller';
import { ProfilesService } from './profiles/profiles.service';
import { ProfilesQuery } from './profiles/profiles.query';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }), DatabaseModule, AuthModule, DashboardModule],
  controllers: [HealthController, RolesController, ProfilesController],
  providers: [ProfilesService, ProfilesQuery],
})
export class AppModule {}

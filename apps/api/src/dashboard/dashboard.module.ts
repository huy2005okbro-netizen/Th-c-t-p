import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { ActionsService } from './actions.service';

@Module({ controllers: [DashboardController], providers: [DashboardService, ActionsService] })
export class DashboardModule {}

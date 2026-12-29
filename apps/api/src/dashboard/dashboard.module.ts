import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { ActionsService } from './actions.service';
import { IngredientsService } from './ingredients.service';

@Module({ controllers: [DashboardController], providers: [DashboardService, ActionsService, IngredientsService] })
export class DashboardModule {}

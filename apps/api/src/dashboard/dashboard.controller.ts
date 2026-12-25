import { Controller, Get, Header, Param, Query, Req } from '@nestjs/common';
import type { AuthRequest } from '../auth/auth.types';
import { DashboardService } from './dashboard.service';

@Controller('bang-dieu-khien')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get(':area')
  @Header('Cache-Control', 'no-store')
  overview(@Param('area') area: string, @Req() request: AuthRequest) {
    return this.dashboard.overview(area, request.identity!.account);
  }

  @Get(':area/:section')
  @Header('Cache-Control', 'no-store')
  browse(@Param('area') area: string, @Param('section') section: string, @Query() query: Record<string, unknown>, @Req() request: AuthRequest) {
    return this.dashboard.browse(area, section, query, request.identity!.account);
  }
}

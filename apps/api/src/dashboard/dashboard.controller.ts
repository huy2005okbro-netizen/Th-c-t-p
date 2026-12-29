import { Body, Controller, Get, Header, HttpCode, Param, Post, Query, Req } from '@nestjs/common';
import { Roles } from '../auth/auth.decorators';
import { ActionsService } from './actions.service';
import type { AuthRequest } from '../auth/auth.types';
import { DashboardService } from './dashboard.service';
import { IngredientsService } from './ingredients.service';

@Controller('bang-dieu-khien')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService, private readonly actions: ActionsService,
    private readonly ingredients: IngredientsService) {}

  @Post('dinh-duong/nguyen-lieu/:operation')
  @Roles('NUTRITIONIST')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  saveIngredient(@Param('operation') operation: string, @Body() body: unknown, @Req() request: AuthRequest) {
    return this.ingredients.save(request.identity!.account, operation, body);
  }

  @Post('ban-giam-hieu/duyet-thuc-don/:id')
  @Roles('PRINCIPAL')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  review(@Param('id') id: string, @Body() body: unknown, @Req() request: AuthRequest) {
    return this.actions.review(id, body, request.identity!.account);
  }

  @Post('giao-vien/diem-danh/:id')
  @Roles('TEACHER')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  attendance(@Param('id') id: string, @Body() body: unknown, @Req() request: AuthRequest) {
    return this.actions.attendance(id, body, request.identity!.account);
  }

  @Post('giao-vien/tinh-trang-an/:id')
  @Roles('TEACHER')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  consumption(@Param('id') id: string, @Body() body: unknown, @Req() request: AuthRequest) {
    return this.actions.consumption(id, body, request.identity!.account);
  }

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

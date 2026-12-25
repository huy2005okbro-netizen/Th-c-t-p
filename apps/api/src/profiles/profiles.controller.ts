import { Body, Controller, Get, Header, HttpCode, Param, Post, Query, Req } from '@nestjs/common';
import { Roles } from '../auth/auth.decorators';
import type { AuthRequest } from '../auth/auth.types';
import { ProfilesService } from './profiles.service';
import { ProfilesQuery } from './profiles.query';

@Controller('ho-so')
@Roles('ADMIN')
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService, private readonly query: ProfilesQuery) {}

  @Get(':kind')
  @Header('Cache-Control', 'no-store')
  list(@Param('kind') kind: string, @Query() query: Record<string, unknown>, @Req() req: AuthRequest) {
    return this.query.list(req.identity!.account,kind,query);
  }

  @Post(':kind/:operation')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  save(@Param('kind') kind: string, @Param('operation') operation: string, @Body() body: unknown, @Req() req: AuthRequest) {
    return this.profiles.save(req.identity!.account,kind,operation,body);
  }
}

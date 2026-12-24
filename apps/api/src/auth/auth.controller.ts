import { Body, Controller, Get, Header, HttpCode, Post, Req, Res } from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { AuthService } from './auth.service';
import { Public } from './auth.decorators';
import type { AuthRequest } from './auth.types';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() body: unknown, @Req() request: AuthRequest, @Res({ passthrough: true }) response: ServerResponse) {
    return this.auth.login(body, request, response);
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  me(@Req() request: AuthRequest) {
    return { account: request.identity!.account, expiresAt: request.identity!.expiresAt };
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  logout(@Req() request: AuthRequest, @Res({ passthrough: true }) response: ServerResponse) {
    return this.auth.logout(request, response);
  }
}

import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AccountsController } from './accounts.controller';
import { AuthGuard } from './auth.guard';
import { SafeExceptionFilter } from './safe-exception.filter';

@Module({
  controllers: [AuthController, AccountsController],
  providers: [AuthService, { provide: APP_GUARD, useClass: AuthGuard }, { provide: APP_FILTER, useClass: SafeExceptionFilter }],
})
export class AuthModule {}

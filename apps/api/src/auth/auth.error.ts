import { HttpException } from '@nestjs/common';

export class AuthError extends HttpException {
  constructor(status: number, code: string, message: string) {
    super({ statusCode: status, code, message }, status);
  }
}

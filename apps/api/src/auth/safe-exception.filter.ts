import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { AuthError } from './auth.error';

@Catch()
export class SafeExceptionFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<ServerResponse>();
    // body-parser có thể ném lỗi trước lớp chuyển đổi HttpException của Nest.
    const parserType = error && typeof error === 'object' && 'type' in error ? error.type : null;
    const status = error instanceof HttpException ? error.getStatus() :
      parserType === 'entity.too.large' ? 413 : parserType === 'entity.parse.failed' ? 400 : 503;
    const messages: Record<number, string> = {
      400: 'Dữ liệu yêu cầu không hợp lệ.', 404: 'Không tìm thấy đường dẫn yêu cầu.',
      413: 'Dữ liệu yêu cầu quá lớn.', 415: 'Định dạng dữ liệu không được hỗ trợ.',
    };
    const detail = error instanceof HttpException ? error.getResponse() : null;
    const healthFailure = status === 503 && detail !== null && typeof detail === 'object' && 'database' in detail;
    const body = error instanceof AuthError ? error.getResponse() : healthFailure ?
      { status: 'error', database: { status: 'down', provider: 'postgresql' }, message: 'Chưa kết nối được cơ sở dữ liệu.' } :
      { statusCode: status, message: messages[status] ?? 'Dịch vụ tạm thời chưa sẵn sàng. Vui lòng thử lại sau.' };
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.end(JSON.stringify(body));
    // Không ghi error/request: lỗi parser/ORM có thể chứa mật khẩu, token hoặc URL DB.
  }
}

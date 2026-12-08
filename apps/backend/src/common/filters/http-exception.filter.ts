import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { MulterError } from 'multer';
import { Prisma } from '../../generated/prisma/client.js';

function tooLargeMessage(req: Request) {
  const sent = Number(req.headers['content-length']);
  const size = Number.isFinite(sent) && sent > 0 ? ` This file is about ${(sent / (1024 * 1024)).toFixed(2)} MB.` : '';
  if (req.path.includes('/uploads/image')) return `Images must be 3 MB or less.${size}`;
  if (req.path.includes('/uploads/video')) return `Videos must be 16 MB or less.${size}`;
  return `File is too large. Images must be 3 MB or less and videos 16 MB or less.${size}`;
}

/** Every error leaves the API in one shape: { statusCode, error, message, path, timestamp }. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const req = host.switchToHttp().getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Something went wrong';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      message =
        typeof body === 'string' ? body : ((body as { message?: string | string[] }).message ?? message);
      // Multer aborts oversize uploads before our validator sees the file; Nest wraps that as a
      // generic "File too large". Replace it with the real limit and the approximate size sent.
      if (status === HttpStatus.PAYLOAD_TOO_LARGE && message === 'File too large') message = tooLargeMessage(req);
    } else if (exception instanceof MulterError) {
      status = exception.code === 'LIMIT_FILE_SIZE' ? HttpStatus.PAYLOAD_TOO_LARGE : HttpStatus.BAD_REQUEST;
      message =
        exception.code === 'LIMIT_FILE_SIZE'
          ? tooLargeMessage(req)
          : exception.message;
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'A record with this value already exists';
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        message = 'Record not found';
      }
    }

    if (status >= 500) this.logger.error(exception);

    res.status(status).json({
      statusCode: status,
      error: HttpStatus[status] ?? 'Error',
      message,
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
    });
  }
}

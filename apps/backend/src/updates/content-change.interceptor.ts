import { Injectable, type CallHandler, type ExecutionContext, type NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { tap, type Observable } from 'rxjs';
import { UpdatesService } from './updates.service.js';

// Admin writes that never change what the public sees.
const IGNORED = ['/admin/contact', '/admin/uploads'];

/** After any successful admin write (POST/PATCH/PUT/DELETE), bump the public content version. */
@Injectable()
export class ContentChangeInterceptor implements NestInterceptor {
  constructor(private readonly updates: UpdatesService) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const path = req.path.replace(/^\/api\/v1/, '');
    const isAdminWrite = req.method !== 'GET' && req.method !== 'HEAD' && path.startsWith('/admin/') && !IGNORED.some((p) => path.startsWith(p));
    return isAdminWrite ? next.handle().pipe(tap(() => this.updates.bump())) : next.handle();
  }
}

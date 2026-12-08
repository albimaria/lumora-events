import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence for cookie auth. Session cookies are SameSite=Lax, and every
 * state-changing request must also carry the custom `X-Requested-With: lumora`
 * header. Browsers will not let another site add a custom header to a
 * cross-origin request without a CORS preflight, which our CORS allowlist rejects.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    if (SAFE.has(req.method)) return true;
    if (req.get('x-requested-with') !== 'lumora') {
      throw new ForbiddenException('Missing CSRF header');
    }
    return true;
  }
}

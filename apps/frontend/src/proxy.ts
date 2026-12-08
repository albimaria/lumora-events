import { NextResponse, type NextRequest } from 'next/server';

const BACKEND = process.env.BACKEND_URL ?? 'http://localhost:4000';
const COOKIE = 'lumora_session';

/**
 * Guards /admin pages before they render. This is the *first* layer only:
 * every admin API call is independently checked by NestJS guards, so even a
 * hand-crafted request without a valid JWT is rejected.
 */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const token = req.cookies.get(COOKIE)?.value;
  const isLogin = pathname === '/admin/login';

  let valid = false;
  if (token) {
    try {
      const res = await fetch(`${BACKEND}/api/v1/auth/me`, { headers: { cookie: `${COOKIE}=${token}` }, cache: 'no-store' });
      valid = res.ok;
    } catch {
      valid = false;
    }
  }

  if (isLogin) {
    return valid ? NextResponse.redirect(new URL('/admin', req.url)) : NextResponse.next();
  }
  if (!valid) {
    const url = new URL('/admin/login', req.url);
    url.searchParams.set('next', pathname + search);
    const res = NextResponse.redirect(url);
    if (token) res.cookies.delete(COOKIE);
    return res;
  }
  return NextResponse.next();
}

export const config = { matcher: ['/admin', '/admin/:path*'] };

import { NextResponse, type NextRequest } from "next/server";
import * as jose from "jose";
import { getJwtSecret } from "@/lib/jwtSecret";
import { PERMANENT_REDIRECTS } from "@/lib/redirects";
import { decodeSlug } from "@/lib/slug";

const ADMIN_BASE = "/4dm1n-n3ur0v4nt4";
const ADMIN_LOGIN = `${ADMIN_BASE}/login`;

// dev only: Turbopack/React dev tooling need eval(); never sent in production
const isDev = process.env.NODE_ENV === "development";

/**
 * Content-Security-Policy. Scripts run only with this request's nonce; 'strict-dynamic'
 * lets those trusted scripts load their own (reCAPTCHA). Styles stay 'unsafe-inline'
 * (framer-motion/GSAP animations and inline style attributes need it).
 */
function buildCsp(nonce: string) {
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https:`,
    `font-src 'self' data:`,
    `connect-src 'self' https://www.google.com https://*.dropboxapi.com https://*.dropboxusercontent.com`,
    `media-src 'self' blob: https://*.dropboxusercontent.com`,
    `frame-src 'self' https://www.google.com https://maps.google.com https://www.recaptcha.net`,
    `worker-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'self'`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

function generateNonce() {
  return btoa(crypto.randomUUID());
}

function withSecurityHeaders(response: NextResponse, csp: string) {
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
}

const isValidToken = async (token: string | undefined) => {
  if (!token) return false;
  try {
    const secret = getJwtSecret();
    if (!secret) return false;
    await jose.jwtVerify(token, secret);
    return true;
  } catch {
    return false;
  }
};

export async function proxy(request: NextRequest) {
  const nonce = generateNonce();
  const csp = buildCsp(nonce);
  const { pathname, search } = request.nextUrl;

  // 1. Changed URLs (e.g. a slug renamed in the CMS): 301 to the new address, keeping the query string.
  const redirectTo = PERMANENT_REDIRECTS[decodeSlug(pathname)];
  if (redirectTo) {
    const url = new URL(redirectTo, request.url);
    url.search = search;
    return withSecurityHeaders(NextResponse.redirect(url, 301), csp);
  }

  // 2. Admin console: every page except the login needs a valid token;
  //    a signed-in admin opening the login page goes to the dashboard.
  //    (API routes check the token themselves with verifyAdmin.)
  const isAdmin = pathname === ADMIN_BASE || pathname.startsWith(`${ADMIN_BASE}/`);
  if (isAdmin) {
    const signedIn = await isValidToken(request.cookies.get("adminToken")?.value);
    if (pathname === ADMIN_LOGIN) {
      if (signedIn) return withSecurityHeaders(NextResponse.redirect(new URL(ADMIN_BASE, request.url)), csp);
    } else if (!signedIn) {
      return withSecurityHeaders(NextResponse.redirect(new URL(ADMIN_LOGIN, request.url)), csp);
    }
  }

  // 3. Next reads the nonce from the request CSP header and adds it to its own scripts.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  return withSecurityHeaders(
    NextResponse.next({ request: { headers: requestHeaders } }),
    csp,
  );
}

// Pages only: API routes, build assets, image optimizer and public files are skipped.
// Must be literal strings (read statically at build time).
export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|assets/|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm)$).*)",
  ],
};

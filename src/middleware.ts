import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import createMiddleware from 'next-intl/middleware';

const intlMiddleware = createMiddleware({
  locales: ['en', 'nl', 'da', 'de', 'es', 'fi', 'fr', 'fr-CA', 'it', 'no', 'pt', 'pt-BR', 'sv'],
  defaultLocale: 'en'
});

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const pathWithoutLocale = path.replace(/^\/(en|nl|da|de|es|fi|fr|fr-CA|it|no|pt|pt-BR|sv)/, "") || "/";
  const isApiRoute = path.startsWith("/api") || pathWithoutLocale.startsWith("/api");

  // Execute next-intl routing middleware first to initialize response headers and locale mapping, bypassing API routes
  const response = isApiRoute ? NextResponse.next() : intlMiddleware(request);

  // Skip auth checks for static assets and Next.js internal paths to avoid returning login HTML
  const isStaticFile = path.match(/\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?|map|json)$/) || path.startsWith("/_next");
  if (isStaticFile) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()


  // Explicit allowlist for public API and page routes that do not require authentication
  const PUBLIC_PREFIXES = ['/api/auth'];
  const isPublicApi = PUBLIC_PREFIXES.some(prefix => pathWithoutLocale.startsWith(prefix));

  const PUBLIC_PAGE_PREFIXES = [
    '/',
    '/login',
    '/register',
    '/about',
    '/blog',
    '/contact',
    '/features',
    '/integrations',
    '/pricing',
    '/privacy',
    '/terms',
  ];

  const isPublicPage =
    pathWithoutLocale === "/" ||
    PUBLIC_PAGE_PREFIXES.some(prefix =>
      prefix !== "/" && (pathWithoutLocale === prefix || pathWithoutLocale.startsWith(prefix + "/"))
    );

  const isProtectedPath = (!isPublicPage && !pathWithoutLocale.startsWith('/api')) || (pathWithoutLocale.startsWith('/api') && !isPublicApi);

  if (isProtectedPath) {
    if (!user) {
      if (pathWithoutLocale.startsWith('/api')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      const localeMatch = path.match(/^\/(en|nl|da|de|es|fi|fr|fr-CA|it|no|pt|pt-BR|sv)\b/);
      const locale = localeMatch ? localeMatch[1] : (request.cookies.get('NEXT_LOCALE')?.value || 'en');
      return NextResponse.redirect(new URL(`/${locale}/login`, request.url))
    }
  }

  // Redirect authenticated traffic trying to access auth pages back to dashboard
  if ((pathWithoutLocale === '/login' || pathWithoutLocale === '/register') && user) {
    const localeMatch = path.match(/^\/(en|nl|da|de|es|fi|fr|fr-CA|it|no|pt|pt-BR|sv)\b/);
    const locale = localeMatch ? localeMatch[1] : (request.cookies.get('NEXT_LOCALE')?.value || 'en');
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url))
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?|map|json)$).*)'],
}

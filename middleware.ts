import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

// Define protected routes
const isProtectedRoute = createRouteMatcher([
  '/',                // Protected dashboard route
  '/courses(.*)',
  '/settings(.*)',
  '/credits(.*)'
]);

// Define routes that require active subscription
const requiresSubscription = createRouteMatcher([
  '/courses/premium(.*)',
  '/courses/mock-tests(.*)'
]);

// Define public routes
const isPublicRoute = createRouteMatcher([
  '/landing',
  '/onboarding',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/beta(.*)',
  '/waitlist(.*)',
  '/api/waitlist(.*)',
  '/api/webhook(.*)',
  '/api/onboarding(.*)',
  '/legal/(.*)',
  '/about(.*)',
  '/contact(.*)',
  '/become-a-tutor(.*)'
]);

export default clerkMiddleware(async (auth, req) => {
  const { userId, redirectToSignIn } = await auth();
  const url = new URL(req.url);

  if (url.pathname === '/' && !userId) {
    return NextResponse.redirect(new URL('/landing', req.url));
  }

  if (isPublicRoute(req)) {
    if (userId && (url.pathname.startsWith('/sign-in') || url.pathname.startsWith('/sign-up'))) {
      return NextResponse.redirect(new URL('/', req.url));
    }
    return NextResponse.next();
  }

  if (isProtectedRoute(req)) {
    if (!userId) {
      return redirectToSignIn({ returnBackUrl: req.url });
    }

    // Onboarding check will be handled in individual pages/layouts
    // to avoid Edge Runtime issues with Prisma

    // Subscription check will be handled in individual pages/layouts
    // to avoid Edge Runtime issues with Prisma

    // (Optional) Remove credit-based logic if not used any more
    // if (req.url.includes('/courses/')) { ... }
  }

  return NextResponse.next();
}, {
  contentSecurityPolicy: {},
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};

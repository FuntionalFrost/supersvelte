// src/hooks.server.ts
import { building } from '$app/env';
import { docsRegistry } from '#lib/docs/index.js';
import { auth } from '#lib/server/auth/index.js';
import { checkRateLimit } from '#lib/server/ratelimit.js';
import { error, redirect } from '@sveltejs/kit';
import { sequence, type Handle, type HandleServerError } from '@sveltejs/kit/hooks';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { createYaxaHook } from 'yaxa-svelte/seo';
import { createSecurityHeadersHook } from 'yaxa-svelte/server';
import { siteConfig } from './site.config';

const securityHeadersHook = createSecurityHeadersHook({
	frameOptions: 'DENY',
	permissionsPolicy: 'camera=(), microphone=(), geolocation=()',
	crossOriginOpenerPolicy: 'same-origin-allow-popups'
});

// 1. All-in-one Yaxa Hook for /robots.txt, /sitemap.xml, /sitemap.xsl, /site.webmanifest, /api/og, and /llms.txt
const yaxaHook = createYaxaHook({
	config: siteConfig,
	sitemap: {
		config: siteConfig,
		staticRoutes: ['/', '/contact', '/privacy', '/refunds', '/support', '/terms', '/vs', '/docs'],
		dynamicRoutes: () =>
			docsRegistry.map((doc) => ({
				loc: `/docs/${doc.slug}`,
				changefreq: 'weekly' as const,
				priority: 0.8
			}))
	},
	llms: {
		config: siteConfig,
		sections: [
			{
				title: 'Documentation',
				description: 'Official SuperSvelte documentation guides and API tutorials',
				links: docsRegistry.map((doc) => ({
					title: doc.title,
					url: `/docs/${doc.slug}`,
					description: doc.description
				}))
			}
		]
	}
});

const PROTECTED_ROUTES = ['/dashboard', '/settings', '/projects'];
const AUTH_ROUTES = ['/login', '/signup', '/forgot-password'];
const EXCLUDED_RATE_LIMIT_PREFIXES = [
	'/api/auth',
	'/api/health',
	'/api/webhooks',
	'/api/cron',
	'/api/uploadthing'
];

const appHandle: Handle = async ({ event, resolve }) => {
	// 1. Guard against DB/Auth execution during build time
	if (building) {
		return resolve(event);
	}

	const pathname = event.url.pathname;

	// 2. Better Auth internal handler (/api/auth/*)
	if (pathname.startsWith('/api/auth')) {
		return svelteKitHandler({ event, resolve, auth, building });
	}

	// 3. Rate limiting (skips webhooks, file uploads, and background workers)
	const isExcludedApi = EXCLUDED_RATE_LIMIT_PREFIXES.some((prefix) => pathname.startsWith(prefix));
	if (
		!isExcludedApi &&
		(pathname.startsWith('/api') || pathname.startsWith('/login') || pathname.startsWith('/signup'))
	) {
		const ip = event.getClientAddress();
		const result = await checkRateLimit(ip);

		if (!result.success) {
			error(429, 'Too many requests. Please slow down.');
		}
	}

	// 4. Populate Better Auth session into event.locals
	const session = await auth.api
		.getSession({
			headers: event.request.headers
		})
		.catch((err) => {
			console.error('[Auth getSession Error]', err);
			return null;
		});

	if (session) {
		event.locals.session = session.session;
		event.locals.user = session.user;
	} else {
		event.locals.session = null;
		event.locals.user = null;
	}

	// 5. Admin Route Protection
	if (pathname.startsWith('/admin')) {
		if (!event.locals.user) {
			const redirectTo = encodeURIComponent(pathname + event.url.search);
			redirect(303, `/login?redirectTo=${redirectTo}`);
		}
		if (event.locals.user.role !== 'admin') {
			error(403, 'Unauthorized. Admin access required.');
		}
	}

	// 6. User Route Protection & Auth Redirect Guards
	const isProtectedRoute = PROTECTED_ROUTES.some((route) => pathname.startsWith(route));
	const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));

	if (isProtectedRoute && !event.locals.user) {
		const redirectTo = encodeURIComponent(pathname + event.url.search);
		redirect(303, `/login?redirectTo=${redirectTo}`);
	}

	if (isAuthRoute && event.locals.user) {
		redirect(303, '/dashboard');
	}

	return resolve(event);
};

export { securityHeadersHook, yaxaHook, appHandle };
export const handle = sequence(securityHeadersHook, yaxaHook, appHandle);

export const handleError: HandleServerError = ({ error, event }) => {
	console.error('[Server Error]', event.url.pathname, error);
	// Never expose raw error internals to the client
	return { message: 'An unexpected error occurred. Please try again.' };
};

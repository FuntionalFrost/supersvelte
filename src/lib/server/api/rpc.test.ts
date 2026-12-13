import type { RequestEvent } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';

vi.mock('#lib/server/db/queries.js', () => ({
	getProjects: vi.fn().mockResolvedValue({ data: [], source: 'Empty (Unauthenticated)' }),
	getPurchaseByLicenseKey: vi.fn().mockImplementation(async (key: string) => {
		if (key === 'VALID-KEY-1234') {
			return {
				licenseKey: 'VALID-KEY-1234',
				status: 'active',
				priceId: 'price_pro_123',
				productId: 'prod_polar_pro_test',
				createdAt: '2026-10-04T12:00:00.000Z'
			};
		}
		return null;
	}),
	invalidateProjectsCache: vi.fn().mockResolvedValue(undefined)
}));

import { GET as getDoc } from '../../../routes/api/doc/+server';
import { GET as getDocs } from '../../../routes/api/docs/+server';
import { POST as postEcho } from '../../../routes/api/echo/+server';
import { GET as getProjects } from '../../../routes/api/projects/+server';
import { GET as getRateLimit } from '../../../routes/api/rate-limited-test/+server';
import { POST as postS3Presign } from '../../../routes/api/s3/presign/+server';
import { POST as postVerifyLicense } from '../../../routes/api/v1/verify-license/+server';

function createMockEvent(path: string, init?: RequestInit): RequestEvent {
	const url = new URL(`http://localhost:5173${path}`);
	const request = new Request(url, init);
	return {
		request,
		url,
		params: {},
		locals: { user: null, session: null },
		cookies: {} as RequestEvent['cookies'],
		fetch,
		getClientAddress: () => '127.0.0.1',
		platform: undefined,
		route: { id: path },
		setHeaders: () => {},
		isDataRequest: false,
		isSubRequest: false,
		tracing: {} as RequestEvent['tracing'],
		isRemoteRequest: false
	} as RequestEvent;
}

describe('SvelteKit + Yaxa OpenAPI RPC Backend', () => {
	it('serves OpenAPI 3.1 schema specification at /api/doc', async () => {
		const res = await getDoc(createMockEvent('/api/doc'));
		expect(res.status).toBe(200);

		const spec = await res.json();
		expect(spec.openapi).toBe('3.1.0');
		expect(spec.info.title).toBe('SuperSvelte API Engine');
		expect(spec.paths).toHaveProperty('/api/projects');
		expect(spec.paths).toHaveProperty('/api/echo');
		expect(spec.paths).toHaveProperty('/api/rate-limited-test');
		expect(spec.paths).toHaveProperty('/api/checkout');
		expect(spec.paths).toHaveProperty('/api/v1/verify-license');
	});

	it('serves interactive Scalar & Swagger UI documentation at /api/docs', async () => {
		const scalarRes = await getDocs(createMockEvent('/api/docs'));
		expect(scalarRes.status).toBe(200);
		const scalarHtml = await scalarRes.text();
		expect(scalarHtml).toContain('scalar');

		const swaggerRes = await getDocs(createMockEvent('/api/docs?theme=swagger'));
		expect(swaggerRes.status).toBe(200);
		const swaggerHtml = await swaggerRes.text();
		expect(swaggerHtml).toContain('swagger-ui');
	});

	it('returns 404 for invalid license key at /api/v1/verify-license', async () => {
		const res = await postVerifyLicense(
			createMockEvent('/api/v1/verify-license', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ licenseKey: 'INVALID-KEY-1234' })
			})
		);

		expect(res.status).toBe(404);
		const body = await res.json();
		expect(body).toEqual({
			valid: false,
			licenseKey: 'INVALID-KEY-1234',
			error: 'Invalid or revoked license key'
		});
	});

	it('returns 200 for valid license key at /api/v1/verify-license', async () => {
		const res = await postVerifyLicense(
			createMockEvent('/api/v1/verify-license', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ licenseKey: 'VALID-KEY-1234' })
			})
		);

		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body).toEqual({
			valid: true,
			licenseKey: 'VALID-KEY-1234',
			status: 'active',
			priceId: 'price_pro_123',
			productId: 'prod_polar_pro_test',
			purchasedAt: '2026-10-04T12:00:00.000Z'
		});
	});

	it('executes /api/echo POST route with Zod body schema validation', async () => {
		const res = await postEcho(
			createMockEvent('/api/echo', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ message: 'Hello SuperSvelte' })
			})
		);

		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body).toEqual({
			echo: 'Hello SuperSvelte',
			length: 17
		});
	});

	it('returns rate limit test status at /api/rate-limited-test', async () => {
		const res = await getRateLimit(
			createMockEvent('/api/rate-limited-test', {
				method: 'GET',
				headers: { 'x-forwarded-for': '127.0.0.1' }
			})
		);

		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body).toHaveProperty('message');
		expect(body).toHaveProperty('remaining');
		expect(body).toHaveProperty('limit');
		expect(body).toHaveProperty('mode');
	});

	it('serves /api/projects GET route', async () => {
		const res = await getProjects(createMockEvent('/api/projects', { method: 'GET' }));

		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body).toHaveProperty('projects');
		expect(body).toHaveProperty('source');
	});

	it('rejects unauthenticated requests to /api/s3/presign with 401', async () => {
		const res = await postS3Presign(
			createMockEvent('/api/s3/presign', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ filename: 'avatar.png' })
			})
		);

		expect(res.status).toBe(401);
	});
});

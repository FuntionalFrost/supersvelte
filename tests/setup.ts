import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Global mock for matchMedia in DOM environment
if (typeof window !== 'undefined') {
	Object.defineProperty(window, 'matchMedia', {
		writable: true,
		value: vi.fn().mockImplementation((query: string) => ({
			matches: false,
			media: query,
			onchange: null,
			addListener: vi.fn(),
			removeListener: vi.fn(),
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
			dispatchEvent: vi.fn()
		}))
	});
}

// Global SvelteKit navigation & environment mocks
vi.mock('$app/navigation', () => ({
	afterNavigate: vi.fn(),
	beforeNavigate: vi.fn(),
	disableScrollHandling: vi.fn(),
	goto: vi.fn(),
	invalidate: vi.fn(),
	invalidateAll: vi.fn(),
	refreshAll: vi.fn(),
	preloadCode: vi.fn(),
	preloadData: vi.fn(),
	pushState: vi.fn(),
	replaceState: vi.fn()
}));

vi.mock('$app/paths', () => ({
	asset: (path: string) => path,
	resolve: (path: string) => path
}));

vi.mock('$app/server', () => ({
	getRequestEvent: vi.fn()
}));

vi.mock('$app/env', () => ({
	browser: typeof window !== 'undefined',
	dev: true,
	building: false,
	version: '3.0.0'
}));

vi.mock('$app/environment', () => ({
	browser: typeof window !== 'undefined',
	dev: true,
	building: false,
	version: '3.0.0'
}));

vi.mock('$app/env/public', () => ({
	PUBLIC_POLAR_PRO_PRODUCT_ID: 'prod_polar_pro_test',
	PUBLIC_POLAR_STANDARD_PRODUCT_ID: 'prod_polar_std_test'
}));

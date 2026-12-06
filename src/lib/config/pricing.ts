// src/lib/config/pricing.ts
import { PUBLIC_POLAR_PRO_PRODUCT_ID, PUBLIC_POLAR_STANDARD_PRODUCT_ID } from '$app/env/public';

export interface PricingPlan {
	id: string;
	productId: string;
	name: string;
	price: number;
	currency?: string;
	badge: string;
	isPopular?: boolean;
	description: string;
	buttonText: string;
	features: string[];
}

export const pricingPlans: PricingPlan[] = [
	{
		id: 'standard',
		productId: PUBLIC_POLAR_STANDARD_PRODUCT_ID,
		name: 'Standard Tier (Demo)',
		price: 99,
		currency: '€',
		badge: 'Demo Tier 1',
		description: 'Example single-developer tier powered by the built-in Polar.sh checkout.',
		buttonText: 'Test Standard Checkout',
		features: [
			'Full Svelte 5 + SvelteKit OpenAPI Reference Flow',
			'Auto-Introspecting /admin CRUD Dashboard',
			'Better Auth (Session + Social Logins)',
			'Drizzle ORM + Neon Serverless Postgres',
			'Dual Storage (UploadThing & S3 / R2 / MinIO)',
			'Resend Mail + In-App Dev Email Viewer',
			'Automated Polar License Key Generation'
		]
	},
	{
		id: 'pro',
		productId: PUBLIC_POLAR_PRO_PRODUCT_ID,
		name: 'Pro Tier (Demo)',
		price: 199,
		currency: '€',
		badge: 'Demo Tier 2',
		isPopular: true,
		description: 'Example multi-tenant / agency tier demonstrating <Gate requiredPlan="pro">.',
		buttonText: 'Test Pro Checkout',
		features: [
			'Everything in Standard Demo Tier',
			'Unlocks <Gate requiredPlan="pro"> UI & Guards',
			'Multi-Tenant Team Workspace Flow',
			'Yaxa Svelte UI Design System & Themes',
			'Polar Customer Portal & VAT Invoices',
			'Signed Webhook Fulfillment Sync'
		]
	}
];

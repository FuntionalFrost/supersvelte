// src/routes/api/v1/verify-license/+server.ts
import { getPurchaseByLicenseKey } from '#lib/server/db/queries.js';
import { yaxaEndpoint } from 'yaxa-svelte/server';
import { z } from 'zod';

const VerifyLicenseInputSchema = z.object({
	licenseKey: z.string().min(1)
});

export const POST = yaxaEndpoint({
	summary: 'Verify active SuperSvelte license key',
	tags: ['Licensing'],
	schema: {
		body: VerifyLicenseInputSchema
	},
	handle: async ({ body }) => {
		const foundPurchase = await getPurchaseByLicenseKey(body.licenseKey);

		if (!foundPurchase || foundPurchase.status !== 'active') {
			return Response.json(
				{
					valid: false,
					licenseKey: body.licenseKey.trim(),
					error: 'Invalid or revoked license key'
				},
				{ status: 404 }
			);
		}

		return {
			valid: true,
			licenseKey: foundPurchase.licenseKey!,
			status: foundPurchase.status,
			priceId: foundPurchase.priceId,
			productId: foundPurchase.productId,
			purchasedAt: foundPurchase.createdAt
		};
	}
});

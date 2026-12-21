// src/routes/api/s3/presign/+server.ts
import { getPresignedUploadUrl, isS3Configured } from '#lib/server/s3.js';
import { idempotencyStore } from '#lib/server/stores.js';
import { problemResponse, requireAuth, yaxaEndpoint } from 'yaxa-svelte/server';
import { z } from 'zod';

const PresignInputSchema = z.object({
	filename: z.string().min(1).default('upload'),
	contentType: z.string().min(1).default('application/octet-stream'),
	prefix: z.string().min(1).default('uploads')
});

export const POST = yaxaEndpoint({
	summary: 'Generate presigned S3 / R2 / MinIO PUT upload URL',
	tags: ['Storage'],
	guards: [requireAuth()],
	idempotency: { store: idempotencyStore },
	schema: {
		body: PresignInputSchema
	},
	handle: async ({ body }) => {
		if (!isS3Configured()) {
			throw problemResponse({
				status: 503,
				title: 'Storage Not Configured',
				detail: 'S3 / Cloudflare R2 is not configured in .env'
			});
		}

		const ext = body.filename.includes('.') ? body.filename.split('.').pop() : '';
		const uniqueId = crypto.randomUUID();
		const key = `${body.prefix}/${uniqueId}${ext ? `.${ext}` : ''}`;

		try {
			const presigned = await getPresignedUploadUrl({
				key,
				contentType: body.contentType,
				expiresIn: 300
			});

			return {
				...presigned,
				publicUrl: presigned.fileUrl,
				url: presigned.fileUrl,
				filename: body.filename
			};
		} catch (err: unknown) {
			const message =
				err instanceof Error ? err.message : 'Failed to generate presigned upload URL';
			throw problemResponse({
				status: 500,
				title: 'Presign Failed',
				detail: message
			});
		}
	}
});

// src/routes/api/realtime/+server.ts
import { realtimeBroadcaster } from '#lib/server/stores.js';
import { requireAuth, yaxaSSE } from 'yaxa-svelte/server';

const activeTimers = new Map<string, ReturnType<typeof setInterval>>();

export const GET = yaxaSSE({
	summary: 'Authenticated real-time SSE heartbeat stream',
	guards: [requireAuth()],
	broadcaster: realtimeBroadcaster,
	channel: (event) => `user:${event.locals.user?.id ?? 'anon'}`,
	keepAliveIntervalMs: 15_000,
	onConnect: ({ connectionId, send, user }) => {
		let count = 1;
		send('heartbeat', { userId: user.id, count });

		const timer = setInterval(() => {
			count++;
			const ok = send('heartbeat', { userId: user.id, count });
			if (!ok) {
				clearInterval(timer);
				activeTimers.delete(connectionId);
			}
		}, 3000);

		activeTimers.set(connectionId, timer);
	},
	onDisconnect: ({ connectionId }) => {
		const timer = activeTimers.get(connectionId);
		if (timer) {
			clearInterval(timer);
			activeTimers.delete(connectionId);
		}
	}
});

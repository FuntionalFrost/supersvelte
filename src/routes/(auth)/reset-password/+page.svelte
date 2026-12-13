<!-- src/routes/(auth)/reset-password/+page.svelte -->
<script lang="ts">
	import { page } from '$app/state';
	import { Alert, Button } from 'yaxa-svelte';
	import { ResetPasswordCard } from 'yaxa-svelte/auth';

	const resetToken = $derived(page.url.searchParams.get('token') ?? '');
</script>

{#if !resetToken}
	<div class="mx-auto w-full max-w-md space-y-4">
		<Alert color="warning" title="Missing or invalid reset token">
			Please request a new password reset link to continue.
		</Alert>
		<Button href="/forgot-password" class="w-full">Request Password Reset</Button>
	</div>
{:else}
	<ResetPasswordCard
		{resetToken}
		title="Set new password"
		subtitle="Choose a strong password for your account"
		callbackURL="/login"
	/>
{/if}

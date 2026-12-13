<!-- src/routes/(auth)/forgot-password/+page.svelte -->
<script lang="ts">
	import { AuthCard } from 'yaxa-svelte/auth';
</script>

<AuthCard
	mode="forgot-password"
	title="Reset your password"
	subtitle="Enter your account email and we'll send you a recovery link"
	showSocial={false}
	showPasskey={false}
	showMagicLinkToggle={false}
	callbackURL="/reset-password"
/>

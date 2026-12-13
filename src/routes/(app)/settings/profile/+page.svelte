<!-- src/routes/(app)/settings/profile/+page.svelte -->
<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { authClient } from '#lib/auth-client.js';
	import { KeyRound, Trash2, UserCog } from '@lucide/svelte';
	import { Button, Card, FormField, Input, toast } from 'yaxa-svelte';
	import type { LayoutData } from '../../$types';

	let { data }: { data: LayoutData } = $props();

	let name = $derived(data.user?.name ?? '');
	let savingProfile = $state(false);

	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let changingPassword = $state(false);

	let confirmDelete = $state(false);
	let deletingAccount = $state(false);

	async function handleUpdateProfile(e: SubmitEvent) {
		e.preventDefault();
		const trimmed = name.trim();
		if (!trimmed) {
			toast.error('Display name cannot be empty');
			return;
		}

		savingProfile = true;
		try {
			const res = await authClient.updateUser({ name: trimmed });
			if (res.error) {
				toast.error('Update failed', res.error.message || 'Could not update profile.');
			} else {
				toast.success('Profile updated');
				await invalidateAll();
			}
		} finally {
			savingProfile = false;
		}
	}

	async function handleChangePassword(e: SubmitEvent) {
		e.preventDefault();
		if (newPassword.length < 8) {
			toast.error('New password must be at least 8 characters');
			return;
		}
		if (newPassword !== confirmPassword) {
			toast.error('New passwords do not match');
			return;
		}

		changingPassword = true;
		try {
			const res = await authClient.changePassword({
				currentPassword,
				newPassword,
				revokeOtherSessions: true
			});
			if (res.error) {
				toast.error('Password change failed', res.error.message || 'Check your current password.');
			} else {
				currentPassword = '';
				newPassword = '';
				confirmPassword = '';
				toast.success('Password updated', 'Other active sessions have been signed out.');
			}
		} finally {
			changingPassword = false;
		}
	}

	async function handleDeleteAccount() {
		deletingAccount = true;
		try {
			const res = await authClient.deleteUser();
			if (res.error) {
				toast.error('Could not delete account', res.error.message || 'Please try again.');
			} else {
				window.location.href = resolve('login');
			}
		} finally {
			deletingAccount = false;
		}
	}
</script>

<div class="mx-auto max-w-3xl space-y-8 p-4 md:p-6">
	<div class="border-b border-border pb-5">
		<h1 class="text-2xl font-bold tracking-tight text-foreground">Profile & Account</h1>
		<p class="text-xs text-muted-foreground">
			Manage your personal details, password, and account lifecycle.
		</p>
	</div>

	<!-- Profile Details -->
	<Card class="space-y-4 p-6">
		<div class="flex items-center gap-2.5 border-b border-border/60 pb-3">
			<UserCog class="size-5 text-primary" />
			<div>
				<h2 class="text-sm font-bold text-foreground">Personal Information</h2>
				<p class="text-xs text-muted-foreground">{data.user?.email}</p>
			</div>
		</div>

		<form onsubmit={handleUpdateProfile} class="space-y-4">
			<FormField label="Display Name" name="name">
				<Input type="text" bind:value={name} placeholder="Your name" required />
			</FormField>

			<Button type="submit" size="sm" disabled={savingProfile}>
				{savingProfile ? 'Saving...' : 'Save Changes'}
			</Button>
		</form>
	</Card>

	<!-- Change Password -->
	<Card class="space-y-4 p-6">
		<div class="flex items-center gap-2.5 border-b border-border/60 pb-3">
			<KeyRound class="size-5 text-indigo-400" />
			<div>
				<h2 class="text-sm font-bold text-foreground">Change Password</h2>
				<p class="text-xs text-muted-foreground">
					Update your password and revoke other active sessions.
				</p>
			</div>
		</div>

		<form onsubmit={handleChangePassword} class="space-y-4">
			<FormField label="Current Password" name="currentPassword">
				<Input type="password" bind:value={currentPassword} required />
			</FormField>

			<FormField label="New Password" name="newPassword">
				<Input type="password" bind:value={newPassword} minlength={8} required />
			</FormField>

			<FormField label="Confirm New Password" name="confirmPassword">
				<Input type="password" bind:value={confirmPassword} minlength={8} required />
			</FormField>

			<Button type="submit" size="sm" disabled={changingPassword}>
				{changingPassword ? 'Updating...' : 'Update Password'}
			</Button>
		</form>
	</Card>

	<!-- Danger Zone -->
	<Card class="space-y-4 border-destructive/40 p-6">
		<div class="flex items-center gap-2.5 border-b border-border/60 pb-3">
			<Trash2 class="size-5 text-destructive" />
			<div>
				<h2 class="text-sm font-bold text-foreground">Delete Account</h2>
				<p class="text-xs text-muted-foreground">
					Permanently delete your account, sessions, and personal records (GDPR Right to Erasure).
				</p>
			</div>
		</div>

		{#if !confirmDelete}
			<Button color="error" variant="outline" size="sm" onclick={() => (confirmDelete = true)}>
				Delete My Account
			</Button>
		{:else}
			<div class="flex flex-wrap items-center gap-3">
				<Button color="error" size="sm" disabled={deletingAccount} onclick={handleDeleteAccount}>
					{deletingAccount ? 'Deleting...' : 'Confirm Permanent Deletion'}
				</Button>
				<Button
					variant="ghost"
					size="sm"
					disabled={deletingAccount}
					onclick={() => (confirmDelete = false)}
				>
					Cancel
				</Button>
			</div>
		{/if}
	</Card>
</div>

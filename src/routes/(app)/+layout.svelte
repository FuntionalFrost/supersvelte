<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { authClient } from '#lib/auth-client.js';
	import { Button, Divider, OrgSwitcher } from 'yaxa-svelte';
	import {
		Activity,
		CreditCard,
		LayoutDashboard,
		LogOut,
		ShieldAlert,
		UserCog,
		Users
	} from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import { ImpersonationBanner } from 'yaxa-svelte/admin';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const navItems = $derived([
		{
			href: resolve('dashboard'),
			label: 'Dashboard',
			icon: LayoutDashboard
		},

		{
			href: resolve('dashboard/billing'),
			label: 'Billing & Plan',
			icon: CreditCard
		},

		{
			href: resolve('settings/team'),
			label: 'Team & Workspaces',
			icon: Users
		},

		{
			href: resolve('settings/profile'),
			label: 'Profile & Account',
			icon: UserCog
		},

		...(data.user?.role === 'admin'
			? [
					{
						href: resolve('admin'),
						label: 'Admin Console',
						icon: ShieldAlert,
						admin: true
					}
				]
			: []),

		{
			href: resolve('test'),
			label: 'Diagnostics (/test)',
			icon: Activity,
			accent: true
		}
	]);
</script>

<!-- src/routes/(app)/+layout.svelte -->

{#if data.session?.impersonatedBy}
	<ImpersonationBanner
		impersonatedUser={data.user}
		onstop={async () => {
			await authClient.admin.stopImpersonating();
			window.location.href = resolve('admin');
		}}
	/>
{/if}

<div class="flex min-h-screen flex-col bg-background md:flex-row">
	<!-- Sidebar -->
	<aside
		class="flex w-full flex-col justify-between border-r border-border bg-card p-4 md:min-h-screen md:w-64"
	>
		<div class="space-y-4">
			<!-- Workspace / Team Selector -->
			<div class="pb-1">
				<OrgSwitcher />
			</div>

			<Divider />

			<!-- Navigation Links -->
			<nav class="space-y-1">
				{#each navItems as item (item.href)}
					{@const isActive = page.url.pathname === item.href}
					<a
						href={item.href}
						class="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors {isActive
							? 'bg-primary/10 font-bold text-primary'
							: item.accent
								? 'text-muted-foreground hover:bg-accent hover:text-foreground'
								: 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'}"
					>
						<item.icon
							class="size-4 {isActive
								? 'text-primary'
								: item.accent
									? 'text-cyan-400'
									: 'text-muted-foreground'}"
						/>
						<span>{item.label}</span>
					</a>
				{/each}
			</nav>
		</div>

		<!-- User Profile & Sign Out -->
		<div class="flex items-center justify-between border-t border-border pt-4">
			<div class="min-w-0 flex-1 truncate pr-2 text-xs">
				<p class="truncate font-semibold text-foreground">{data.user?.name ?? 'Developer'}</p>
				<p class="truncate text-muted-foreground">{data.user?.email ?? ''}</p>
			</div>

			<form method="POST" action="{resolve('dashboard')}?/signOut" use:enhance>
				<Button
					variant="ghost"
					size="sm"
					type="submit"
					class="size-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
					title="Sign Out"
				>
					<LogOut class="size-4" />
				</Button>
			</form>
		</div>
	</aside>

	<!-- Main Content Area -->
	<main class="flex-1 p-4 sm:p-6 md:p-8">
		{@render children()}
	</main>
</div>

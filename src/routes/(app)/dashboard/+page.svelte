<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { client } from '#lib/api-client.js';
	import {
		Activity,
		ArrowRight,
		CreditCard,
		FolderKanban,
		Plus,
		ShieldCheck,
		Trash2,
		Users
	} from '@lucide/svelte';
	import { Badge, Button, EmptyState, Input, toast } from 'yaxa-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let projectList = $derived(data.projects ?? []);
	let newProjectName = $state('');
	let creating = $state(false);
	let deletingId = $state<string | null>(null);

	async function refreshProjects() {
		const res = await client['/api/projects'].get();
		if (res.ok && res.data?.projects) {
			projectList = res.data.projects;
		}
	}

	async function handleCreateProject(e: SubmitEvent) {
		e.preventDefault();
		const name = newProjectName.trim();
		if (!name) return;

		creating = true;
		try {
			const res = await client['/api/projects'].post({ body: { name } });
			if (res.ok && res.data?.project) {
				newProjectName = '';
				toast.success('Project created', `"${res.data.project.name}" added to your workspace.`);
				await refreshProjects();
			} else if (!res.ok) {
				toast.error('Could not create project', res.error.detail || res.error.title);
			}
		} finally {
			creating = false;
		}
	}

	async function handleDeleteProject(id: string) {
		deletingId = id;
		try {
			const res = await client['/api/projects/[id]'].delete({ params: { id } });
			if (res.ok) {
				projectList = projectList.filter((p) => p.id !== id);
				toast.success('Project deleted');
			} else {
				toast.error('Could not delete project', res.error.detail || res.error.title);
			}
		} finally {
			deletingId = null;
		}
	}
</script>

<!-- src/routes/(app)/dashboard/+page.svelte -->

<div class="mx-auto max-w-5xl space-y-8 p-4 md:p-6">
	<!-- Top Bar -->
	<div class="flex items-center justify-between border-b border-border pb-5">
		<div>
			<h1 class="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
			<p class="text-xs text-muted-foreground">
				Welcome back, <span class="font-semibold text-foreground">
					{data.user?.name || data.user?.email}
				</span>!
			</p>
		</div>

		<form method="POST" action="?/signOut" use:enhance>
			<Button variant="outline" size="sm" type="submit" class="text-xs font-semibold">
				Sign Out
			</Button>
		</form>
	</div>

	<!-- Active Session & Workspace Banner -->
	<div
		class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-6 shadow-xs"
	>
		<div class="space-y-1">
			<div class="flex items-center gap-2">
				<ShieldCheck class="size-4 text-emerald-500" />
				<span class="text-xs font-bold text-foreground">Session Status: Active</span>
			</div>
			<p class="font-mono text-[11px] text-muted-foreground">User ID: {data.user?.id}</p>
		</div>

		<Badge color="info" variant="subtle">
			{data.organization?.name || 'Personal Workspace'}
		</Badge>
	</div>

	<!-- Workspace Projects CRUD -->
	<section class="space-y-4 rounded-xl border border-border bg-card p-6 shadow-xs">
		<div class="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4">
			<div class="flex items-center gap-2.5">
				<FolderKanban class="size-5 text-primary" />
				<div>
					<h2 class="text-sm font-bold text-foreground">Workspace Projects</h2>
					<p class="text-xs text-muted-foreground">
						Scoped to {data.organization?.name || 'your personal account'} with Upstash Redis caching
					</p>
				</div>
			</div>

			<form onsubmit={handleCreateProject} class="flex w-full gap-2 sm:w-auto">
				<Input
					type="text"
					bind:value={newProjectName}
					placeholder="New project name..."
					class="h-9 text-xs sm:w-56"
				/>
				<Button type="submit" size="sm" disabled={creating || !newProjectName.trim()}>
					<Plus class="mr-1.5 size-3.5" />
					<span>{creating ? 'Adding...' : 'New Project'}</span>
				</Button>
			</form>
		</div>

		{#if projectList.length === 0}
			<EmptyState
				title="No projects yet"
				description="Create your first project above to test tenant-scoped Postgres + Redis caching."
			/>
		{:else}
			<div class="divide-y divide-border/60">
				{#each projectList as proj (proj.id)}
					<div class="flex items-center justify-between gap-4 py-3">
						<div class="min-w-0">
							<p class="truncate text-sm font-semibold text-foreground">{proj.name}</p>
							<p class="truncate font-mono text-[11px] text-muted-foreground">{proj.slug}</p>
						</div>

						<Button
							variant="ghost"
							size="sm"
							disabled={deletingId === proj.id}
							onclick={() => handleDeleteProject(proj.id)}
							aria-label="Delete project {proj.name}"
						>
							<Trash2 class="size-4 text-muted-foreground hover:text-destructive" />
						</Button>
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<!-- Quick Action Navigation Grid -->
	<div class="grid gap-4 sm:grid-cols-3">
		<a
			href={resolve('dashboard/billing')}
			class="group flex flex-col justify-between space-y-4 rounded-xl border border-border bg-card p-5 transition hover:border-primary/50 hover:bg-accent/30"
		>
			<div class="space-y-2">
				<CreditCard class="size-5 text-primary" />
				<h3 class="text-sm font-bold text-foreground">Billing & Licences</h3>
				<p class="text-xs text-muted-foreground">
					Manage Polar subscriptions, view invoices, or upgrade plans.
				</p>
			</div>
			<div
				class="inline-flex items-center gap-1 text-xs font-semibold text-primary group-hover:underline"
			>
				<span>Manage Billing</span>
				<ArrowRight class="size-3" />
			</div>
		</a>

		<a
			href={resolve('settings/team')}
			class="group flex flex-col justify-between space-y-4 rounded-xl border border-border bg-card p-5 transition hover:border-primary/50 hover:bg-accent/30"
		>
			<div class="space-y-2">
				<Users class="size-5 text-indigo-400" />
				<h3 class="text-sm font-bold text-foreground">Team Workspaces</h3>
				<p class="text-xs text-muted-foreground">
					Invite teammates, manage roles, and create organizations.
				</p>
			</div>
			<div
				class="inline-flex items-center gap-1 text-xs font-semibold text-primary group-hover:underline"
			>
				<span>Manage Workspaces</span>
				<ArrowRight class="size-3" />
			</div>
		</a>

		<a
			href={resolve('test')}
			class="group flex flex-col justify-between space-y-4 rounded-xl border border-border bg-card p-5 transition hover:border-primary/50 hover:bg-accent/30"
		>
			<div class="space-y-2">
				<Activity class="size-5 text-cyan-400" />
				<h3 class="text-sm font-bold text-foreground">System Diagnostics</h3>
				<p class="text-xs text-muted-foreground">
					Test live OpenAPI RPC, Drizzle DB queries, UploadThing, and SSE streams.
				</p>
			</div>
			<div
				class="inline-flex items-center gap-1 text-xs font-semibold text-primary group-hover:underline"
			>
				<span>Run Benchmarks</span>
				<ArrowRight class="size-3" />
			</div>
		</a>
	</div>
</div>

<script lang="ts">
	import { ModeWatcher, mode, toggleMode } from 'mode-watcher';
	import * as Tabs from '$lib/components/ui/tabs';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { ScrollArea } from '$lib/components/ui/scroll-area';
	import IconBtn from '$lib/components/IconBtn.svelte';
	import Viewport from '$lib/components/Viewport.svelte';
	import VectorMode from '$lib/components/modes/VectorMode.svelte';
	import TransformMode from '$lib/components/modes/TransformMode.svelte';
	import DeterminantMode from '$lib/components/modes/DeterminantMode.svelte';
	import EigenMode from '$lib/components/modes/EigenMode.svelte';
	import SystemMode from '$lib/components/modes/SystemMode.svelte';
	import { view, type Tab } from '$lib/state.svelte';
	import type { Scene3D } from '$lib/three/scene';
	import Sun from '@lucide/svelte/icons/sun';
	import Moon from '@lucide/svelte/icons/moon';
	import Maximize from '@lucide/svelte/icons/maximize';
	import Minimize from '@lucide/svelte/icons/minimize';

	let scene = $state<Scene3D>();
	let fullscreen = $state(false);
	const canFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled;

	const TABS: { id: Tab; label: string; blurb: string }[] = [
		{ id: 'vektor', label: 'Vektor', blurb: 'Operasi vektor: jumlah, hasil kali titik & silang, proyeksi.' },
		{ id: 'transformasi', label: 'Matriks', blurb: 'Matriks sebagai transformasi linear ruang 3D.' },
		{ id: 'determinan', label: 'Determinan', blurb: 'Determinan sebagai faktor perubahan volume & orientasi.' },
		{ id: 'eigen', label: 'Eigen', blurb: 'Arah yang hanya diskalakan: Av = λv.' },
		{ id: 'spl', label: 'SPL', blurb: 'Sistem persamaan linear sebagai perpotongan bidang.' }
	];
	const current = $derived(TABS.find((t) => t.id === view.tab)!);

	function toggleFullscreen() {
		if (document.fullscreenElement) document.exitFullscreen();
		else document.documentElement.requestFullscreen().catch(() => {});
	}

	$effect(() => {
		const sync = () => (fullscreen = !!document.fullscreenElement);
		document.addEventListener('fullscreenchange', sync);
		return () => document.removeEventListener('fullscreenchange', sync);
	});
</script>

<ModeWatcher />
<Tooltip.Provider delayDuration={300}>
	<div class="flex h-dvh flex-col">
		<header class="flex h-14 shrink-0 items-center gap-3 border-b px-3 sm:px-4">
			<img src="./favicon.svg" alt="" class="size-7" />
			<div class="min-w-0 leading-tight">
				<h1 class="text-base font-semibold tracking-tight">Vectora</h1>
				<p class="text-muted-foreground hidden truncate text-xs sm:block">Visualisasi aljabar linear 3D interaktif</p>
			</div>
			<div class="ml-auto flex items-center gap-1">
				<IconBtn
					label={mode.current === 'dark' ? 'Mode terang' : 'Mode gelap'}
					onclick={toggleMode}
				>
					{#if mode.current === 'dark'}<Sun />{:else}<Moon />{/if}
				</IconBtn>
				{#if canFullscreen}
					<IconBtn label={fullscreen ? 'Keluar layar penuh' : 'Layar penuh'} onclick={toggleFullscreen}>
						{#if fullscreen}<Minimize />{:else}<Maximize />{/if}
					</IconBtn>
				{/if}
			</div>
		</header>

		<div class="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
			<aside class="bg-sidebar flex min-h-0 flex-1 flex-col border-t md:w-[380px] md:flex-none md:border-t-0 md:border-r">
				<div class="space-y-2 border-b p-3">
					<Tabs.Root bind:value={view.tab}>
						<Tabs.List class="w-full">
							{#each TABS as t (t.id)}
								<Tabs.Trigger value={t.id} class="px-1.5 text-xs sm:text-sm">{t.label}</Tabs.Trigger>
							{/each}
						</Tabs.List>
					</Tabs.Root>
					<p class="text-muted-foreground text-xs">{current.blurb}</p>
				</div>
				<ScrollArea class="min-h-0 flex-1">
					<div class="space-y-5 p-4">
						{#if scene}
							{#key view.tab}
								{#if view.tab === 'vektor'}
									<VectorMode {scene} />
								{:else if view.tab === 'transformasi'}
									<TransformMode {scene} />
								{:else if view.tab === 'determinan'}
									<DeterminantMode {scene} />
								{:else if view.tab === 'eigen'}
									<EigenMode {scene} />
								{:else}
									<SystemMode {scene} />
								{/if}
							{/key}
						{/if}
					</div>
				</ScrollArea>
			</aside>
			<main class="h-[52dvh] shrink-0 md:h-auto md:min-w-0 md:flex-1">
				<Viewport bind:scene />
			</main>
		</div>
	</div>
</Tooltip.Provider>

/// <reference types="vitest/config" />
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import path from 'node:path';

// Deployed as a GitHub Pages project site: https://rendicahya.github.io/vectora/
export default defineConfig({
	base: process.env.BASE_PATH ?? '/vectora/',
	plugins: [tailwindcss(), svelte()],
	resolve: {
		alias: { $lib: path.resolve('./src/lib') }
	},
	build: { chunkSizeWarningLimit: 1000 },
	test: { include: ['src/**/*.test.ts'] }
});

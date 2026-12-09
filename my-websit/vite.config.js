import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const base = process.env.GITHUB_ACTIONS === 'true' ? '/FYP' : '';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter(),
			paths: { base }
		})
	]
});

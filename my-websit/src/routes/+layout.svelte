
<script>
	let { children } = $props();
	import logoUrl from '../lib/assets/Sprite-0024.png';
	import '@fontsource-variable/handjet/elsh.css';
	import { asset } from '$app/paths';
	import { onMount } from 'svelte';

	let logoVisible = $state(true);

	onMount(() => {
		/** @type {number | undefined} */
		let idleTimer;
		const idleDelay = 2200;

		const handleActivity = () => {
			logoVisible = false;
			window.clearTimeout(idleTimer);
			idleTimer = window.setTimeout(() => {
				logoVisible = true;
			}, idleDelay);
		};

		const activityEvents = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart'];
		activityEvents.forEach((eventName) => {
			window.addEventListener(eventName, handleActivity, { passive: true });
		});

		return () => {
			window.clearTimeout(idleTimer);
			activityEvents.forEach((eventName) => {
				window.removeEventListener(eventName, handleActivity);
			});
		};
	});
</script>

<svelte:head>
	<link rel="icon" type="image/png" href={asset('favicon.png')} />
	<link rel="apple-touch-icon" href={asset('favicon.png')} />
	<link rel="manifest" href={asset('manifest.webmanifest')} />
</svelte:head>

<main>
	<img class:logo-hidden={!logoVisible} class="site-logo" src={logoUrl} alt="WEBPET" />
	{@render children()}
</main>

<style>
	:global(*) {
		box-sizing: border-box;
	}

	:global(body) {
		margin: 0;
		min-height: 100vh;
		font-family: 'Handjet Variable', sans-serif;
		font-variation-settings: 'ELSH' 2;
		background-color: #f8f8f8;
		background-image: url('/pixel-background.svg');
		background-repeat: repeat;
	}

	main {
		display: grid;
		min-height: 100vh;
		padding: 16px;
		place-items: center;
	}

	.site-logo {
		position: fixed;
		top: 32px;
		right: 32px;
		left: auto;
		width: clamp(160px, 18vw, 240px);
		height: auto;
		image-rendering: pixelated;
		z-index: 10;
		opacity: .75;
		transition: opacity 320ms ease;
	}

	.site-logo.logo-hidden {
		opacity: 0;
		pointer-events: none;
	}

	@media (max-width: 700px) {
		.site-logo {
			top: 16px;
			right: 16px;
			left: auto;
			width: 150px;
		}
	}
</style>

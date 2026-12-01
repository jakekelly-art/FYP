<script>
	import { onMount } from 'svelte';
	import pupIdleSpriteUrl from '../lib/assets/PUP-IDLE.png';
	import pupWalkSheetUrl from '../lib/assets/Pup-walk.png';
	import idleSpriteUrl from '../lib/assets/Sprite-0008.png';
	import eatSheetUrl from '../lib/assets/Sprite-0008-Sheet.png';
	import walkSheetUrl from '../lib/assets/DOG-WALKSHEET.png';
	import actionSpriteOne from '../lib/assets/Sprite-0010.png';
	import actionSpriteTwo from '../lib/assets/Sprite-0012.png';
	import actionSpriteThree from '../lib/assets/Sprite-0014.png';
	import hungrySpriteUrl from '../lib/assets/HUNGRY.png';
	import currencySpriteUrl from '../lib/assets/Sprite-0029.png';

	let hunger = $state(100);
	let eating = $state(false);
	let currency = $state(100);
	let isGrown = $state(false);

	function feedPet() {
		if (hunger < 100 && !eating) {
			eating = true;
			currency += 1;
		}
	}

	/** @type {HTMLCanvasElement} */
	let canvas;

	onMount(() => {
		let previousHungerUpdate = Date.now();
		const hungerTimer = window.setInterval(() => {
			const now = Date.now();
			const elapsedSeconds = (now - previousHungerUpdate) / 1000;
			previousHungerUpdate = now;
			hunger = eating
				? Math.min(100, hunger + elapsedSeconds * 5)
				: Math.max(0, hunger - elapsedSeconds * 100);
		}, 100);
		const context = canvas.getContext('2d');

		if (!context) {
			window.clearInterval(hungerTimer);
			throw new Error('Could not initialize the pet canvas.');
		}

		const states = {
			idle: { minDuration: 800, maxDuration: 4200 },
			walking: { minDuration: 600, maxDuration: 3000 }
		};
		const idleSprite = new Image();
		const eatSheet = new Image();
		const walkSheet = new Image();
		const pupIdleSprite = new Image();
		const pupWalkSheet = new Image();
		const hungrySprite = new Image();
		const frameWidth = 160;
		const frameHeight = 240;
		/** @type {'idle' | 'walking'} */
		let state = 'idle';
		let stateTime =
			states.idle.minDuration + Math.random() * (states.idle.maxDuration - states.idle.minDuration);
		let walkSpeed = 75;
		/** @type {number | undefined} */
		let previousTime;
		let walkFrame = 0;
		let frameTime = 0;
		let idleFrame = 0;
		let idleFrameTime = 0;
		let eatFrame = 0;
		let eatFrameTime = 0;
		let wasEating = false;
		let x = (canvas.width - frameWidth) / 2;
		let direction = Math.random() < 0.5 ? -1 : 1;
		let started = false;
		/** @type {number | undefined} */
		let frameId;
		const growthTimer = window.setTimeout(() => {
			isGrown = true;
			walkFrame = 0;
			frameTime = 0;
		}, 30_000);

		const nextState = () => {
			state = state === 'idle' ? 'walking' : 'idle';
			const duration = states[state];
			stateTime =
				duration.minDuration + Math.random() * (duration.maxDuration - duration.minDuration);

			if (state === 'walking') {
				const atLeftEdge = x <= 0;
				const atRightEdge = x >= canvas.width - frameWidth;

				if (atLeftEdge) {
					direction = 1;
				} else if (atRightEdge) {
					direction = -1;
				} else if (Math.random() < 0.4) {
					direction *= -1;
				}

				walkSpeed = 35 + Math.random() * 85;
				walkFrame = 0;
				frameTime = 0;
			} else {
				idleFrame = 0;
				idleFrameTime = 0;
			}
		};

		const drawPet = () => {
			const image =
				eating && isGrown
					? eatSheet
					: state === 'walking'
						? isGrown
							? walkSheet
							: pupWalkSheet
						: isGrown
							? idleSprite
							: pupIdleSprite;
			const sourceX = eating && isGrown
				? eatFrame * frameWidth
				: state === 'walking'
					? walkFrame * frameWidth
					: !isGrown && !eating
						? idleFrame * frameWidth
						: 0;
			const y = canvas.height - frameHeight;
			const flipHorizontally =
				eating ? false : state === 'walking' ? direction > 0 : direction < 0;

			context.save();
			if (flipHorizontally) {
				context.translate(x + frameWidth, 0);
				context.scale(-1, 1);
				context.drawImage(
					image,
					sourceX,
					0,
					frameWidth,
					frameHeight,
					0,
					y,
					frameWidth,
					frameHeight
				);
			} else {
				context.drawImage(
					image,
					sourceX,
					0,
					frameWidth,
					frameHeight,
					x,
					y,
					frameWidth,
					frameHeight
				);
			}
			context.restore();
		};

		/** @param {number} time */
		const animate = (time) => {
			if (
				!idleSprite.complete ||
				!idleSprite.naturalWidth ||
				!eatSheet.complete ||
				!eatSheet.naturalWidth ||
				!walkSheet.complete ||
				!walkSheet.naturalWidth ||
				!pupIdleSprite.complete ||
				!pupIdleSprite.naturalWidth ||
				!pupWalkSheet.complete ||
				!pupWalkSheet.naturalWidth
			) {
				frameId = requestAnimationFrame(animate);
				return;
			}

			const delta = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, 0.05);
			previousTime = time;

			if (eating) {
				if (!wasEating) {
					wasEating = true;
					eatFrame = 0;
					eatFrameTime = 0;
				}

				eatFrameTime += delta;
				if (eatFrameTime >= 0.14) {
					eatFrameTime %= 0.14;
					const frameCount = Math.floor(eatSheet.naturalWidth / frameWidth);
					eatFrame = (eatFrame + 1) % frameCount;
					if (hunger >= 100) {
						eating = false;
						wasEating = false;
						eatFrame = 0;
						state = 'idle';
						stateTime =
							states.idle.minDuration +
							Math.random() * (states.idle.maxDuration - states.idle.minDuration);
					}
				}
			} else {
				wasEating = false;
				if (stateTime <= 0) {
					nextState();
				}
				stateTime -= delta * 1000;

				if (state === 'walking') {
					x += direction * walkSpeed * delta;
					frameTime += delta;
					if (frameTime >= 0.12) {
						const frameCount = Math.floor(walkSheet.naturalWidth / frameWidth);
						walkFrame = (walkFrame + Math.floor(frameTime / 0.12)) % frameCount;
						frameTime %= 0.12;
					}
					if (x <= 0 || x >= canvas.width - frameWidth) {
						x = Math.max(0, Math.min(canvas.width - frameWidth, x));
						direction *= -1;
					}
				} else if (!isGrown) {
					idleFrameTime += delta;
					if (idleFrameTime >= 0.3) {
						const frameCount = Math.floor(pupIdleSprite.naturalWidth / frameWidth);
						idleFrame = (idleFrame + Math.floor(idleFrameTime / 0.3)) % frameCount;
						idleFrameTime %= 0.3;
					}
				}
			}

			context.clearRect(0, 0, canvas.width, canvas.height);
			drawPet();
			if (hunger < 20 && hungrySprite.complete && hungrySprite.naturalWidth > 0) {
				const alertWidth = 80;
				const alertHeight = (alertWidth * hungrySprite.naturalHeight) / hungrySprite.naturalWidth;
				context.drawImage(
					hungrySprite,
					x + (frameWidth - alertWidth) / 2,
					canvas.height - frameHeight - alertHeight,
					alertWidth,
					alertHeight
				);
			}

			frameId = requestAnimationFrame(animate);
		};

		const startAnimation = () => {
			if (
				started ||
				!idleSprite.complete ||
				!eatSheet.complete ||
				!walkSheet.complete ||
				!pupIdleSprite.complete ||
				!pupWalkSheet.complete
			) return;
			started = true;
			x = (canvas.width - frameWidth) / 2;
			frameId = requestAnimationFrame(animate);
		};
		idleSprite.onerror = () => {
			console.error(`Failed to load idle pet sprite: ${idleSpriteUrl}`);
		};
		eatSheet.onerror = () => {
			console.error(`Failed to load pet eating sprite sheet: ${eatSheetUrl}`);
		};
		walkSheet.onerror = () => {
			console.error(`Failed to load pet walking sprite sheet: ${walkSheetUrl}`);
		};
		pupIdleSprite.onerror = () => {
			console.error(`Failed to load puppy idle sprite sheet: ${pupIdleSpriteUrl}`);
		};
		pupWalkSheet.onerror = () => {
			console.error(`Failed to load puppy walking sprite sheet: ${pupWalkSheetUrl}`);
		};
		hungrySprite.onerror = () => {
			console.error(`Failed to load hunger alert sprite: ${hungrySpriteUrl}`);
		};
		idleSprite.onload = startAnimation;
		eatSheet.onload = startAnimation;
		walkSheet.onload = startAnimation;
		pupIdleSprite.onload = startAnimation;
		pupWalkSheet.onload = startAnimation;
		idleSprite.src = idleSpriteUrl;
		eatSheet.src = eatSheetUrl;
		walkSheet.src = walkSheetUrl;
		pupIdleSprite.src = pupIdleSpriteUrl;
		pupWalkSheet.src = pupWalkSheetUrl;
		hungrySprite.src = hungrySpriteUrl;

		return () => {
			window.clearInterval(hungerTimer);
			window.clearTimeout(growthTimer);
			if (frameId !== undefined) {
				cancelAnimationFrame(frameId);
			}
		};
	});
</script>

<svelte:head>
	<title>Pet Canvas</title>
</svelte:head>

<section class="game">
	<div class="needs" aria-label="Pet needs">
		<div class="need">
			<div
				class="need-bar hunger"
				role="progressbar"
				aria-label="Hunger"
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow={Math.round(hunger)}
			>
				<div class="need-fill" style={`width: ${hunger}%`}></div>
			</div>
		</div>
		<div class="need">
			<div
				class="need-bar energy"
				role="progressbar"
				aria-label="Energy"
				aria-valuemin="0"
				aria-valuemax="100"
				aria-valuenow="100"
			>
				<div class="need-fill"></div>
			</div>
		</div>
	</div>

	<div class="canvas-wrap">
		<div class="currency" role="img" aria-label={`Currency: $${currency}`}>
			<img src={currencySpriteUrl} alt="" />
			<span>{currency}</span>
		</div>
		<canvas
			bind:this={canvas}
			class="pet-canvas"
			width="1000"
			height="750"
			aria-label="A pet NPC who wanders along the bottom of the canvas."
		>
			Pet NPC
		</canvas>
	</div>

	<nav class="actions" aria-label="Pet actions">
		<button class="action-button" type="button" aria-label="Feed pet" onclick={feedPet}>
			<img src={actionSpriteOne} alt="" />
		</button>
		<button class="action-button" type="button" aria-label="Action 2">
			<img src={actionSpriteTwo} alt="" />
		</button>
		<button class="action-button" type="button" aria-label="Action 3">
			<img src={actionSpriteThree} alt="" />
		</button>
		<button class="action-button" type="button" aria-label="Empty action slot 4" disabled></button>
	</nav>
</section>

<style>
	.game {
		width: min(1000px, calc(100vw - 32px), max(240px, calc((100vh - 176px) * 4 / 3)));
	}

	.needs {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 8px;
		margin-bottom: 16px;
	}

	.need-bar {
		height: 50px;
		padding: 0;
		border: 5px solid #111;
	}

	.need-fill {
		width: 100%;
		height: 100%;
	}

	.hunger .need-fill {
		background: #ffc393;
	}

	.energy .need-fill {
		background: #baffbf;
	}

	.pet-canvas {
		display: block;
		width: 100%;
		height: auto;
		background: white;
		outline: 5px solid #111;
		image-rendering: pixelated;
	}

	.canvas-wrap {
		position: relative;
	}

	.currency {
		position: absolute;
		top: 12px;
		left: 12px;
		z-index: 1;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 4px 10px 4px 6px;
		background: #fff;
		color: #111;
		font-size: clamp(48px, 8vw, 36px);
		font-weight:500;
		line-height: 1;
	}

	.currency img {
		width: 80px;
		height: auto;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.actions {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 16px;
		margin-top: 20px;
	}

	.action-button {
		display: grid;
		min-width: 0;
		aspect-ratio: 1.2;
		padding: 12px;
		place-items: center;
		border: 5px solid #111;
		border-radius: 0;
		background: #fff;
		cursor: pointer;
		image-rendering: pixelated;
	}

	.action-button img {
		width: min(64px, 100%);
		height: min(64px, 100%);
		object-fit: contain;
		image-rendering: pixelated;
		filter: brightness(0);
	}

	.action-button:not(:disabled):hover {
		background: #111;
	}

	.action-button:not(:disabled):hover img {
		filter: none;
	}

	.action-button:focus-visible {
		outline: 4px solid #555;
		outline-offset: 4px;
	}

	.action-button:disabled {
		cursor: default;
	}

	@media (max-width: 520px) {
		.needs {
			gap: 6px;
			margin-bottom: 10px;
		}

		.actions {
			gap: 8px;
			margin-top: 12px;
		}

		.action-button {
			padding: 8px;
			border-width: 5px;
		}
	}
</style>

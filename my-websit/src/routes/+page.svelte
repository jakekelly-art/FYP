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
	import sittingSpriteUrl from '../lib/assets/SIT_CHAIRS.png';
	import currencySpriteUrl from '../lib/assets/Sprite-0029.png';
	import bitBiteLogoUrl from '../lib/assets/bit bite.png';
	import appleSpriteUrl from '../lib/assets/apple.png';
	import cookiesSpriteUrl from '../lib/assets/cookies.png';
	import eggSpriteUrl from '../lib/assets/egg.png';
	import orangeSpriteUrl from '../lib/assets/orange.png';
	import sandwichSpriteUrl from '../lib/assets/sandwiich.png';
	import barkSheetUrl from '../lib/assets/BARCK-Sheet.png';
	import barkOneUrl from '../lib/assets/Bark1.mp3';
	import barkTwoUrl from '../lib/assets/Bark2.mp3';
	import barkThreeUrl from '../lib/assets/Bark3.mp3';
	import hungerIconUrl from '../lib/assets/hunger.png';
	import energyIconUrl from '../lib/assets/energy.png';
	import droppingsSheetUrl from '../lib/assets/Sprite-0017-Sheet.png';
	import buildFurnitureSpriteUrl from '../lib/assets/BUILD.png';
	import chairSpriteUrl from '../lib/assets/CHAIR.png';
	import presentSpriteUrl from '../lib/assets/present.png';
	import posterSpriteUrl from '../lib/assets/POSTER.png';
	import posterOneSpriteUrl from '../lib/assets/POSTER1.png';
	import posterTwoSpriteUrl from '../lib/assets/POSTER2.png';
	import tableSpriteUrl from '../lib/assets/TABLE.png';
	import webInteriorsLogoUrl from '../lib/assets/web interiors.png';

	const foods = [
		{ id: 'apple', name: 'An Apple', price: 8, image: appleSpriteUrl },
		{ id: 'cookies', name: 'Cookies and Cream', price: 12, image: cookiesSpriteUrl },
		{ id: 'egg', name: 'An Egg', price: 5, image: eggSpriteUrl },
		{ id: 'orange', name: 'An Orange', price: 6, image: orangeSpriteUrl },
		{ id: 'sandwich', name: 'A Sandwich', price: 15, image: sandwichSpriteUrl }
	];
	const posterImagePool = [posterSpriteUrl, posterOneSpriteUrl, posterTwoSpriteUrl];
	/** @typedef {{ id: string, name: string, price: number, image: string, width: number, height: number, layer: 'poster' | 'furniture' }} FurnitureItem */
	/** @typedef {{ id: string, image: string, x: number, y: number, width: number, height: number, layer: 'poster' | 'furniture', placedAt: number }} PlacedFurniture */
	/** @type {FurnitureItem[]} */
	const furnitureCatalog = [
		{
			id: 'christmas-tree',
			name: 'Christmas Tree',
			price: 25,
			image: buildFurnitureSpriteUrl,
			width: 210,
			height: 310,
			layer: 'furniture'
		},
		{
			id: 'chair',
			name: 'Chair',
			price: 25,
			image: chairSpriteUrl,
			width: 80,
			height: 90,
			layer: 'furniture'
		},
		{
			id: 'present',
			name: 'Present',
			price: 25,
			image: presentSpriteUrl,
			width: 80,
			height: 80,
			layer: 'furniture'
		},
		{
			id: 'poster',
			name: 'Poster',
			price: 25,
			image: posterSpriteUrl,
			width: 160,
			height: 280,
			layer: 'poster'
		},
		{
			id: 'table',
			name: 'Table',
			price: 25,
			image: tableSpriteUrl,
			width: 110,
			height: 80,
			layer: 'furniture'
		}
	];
	const furnitureImageUrls = [
		...new Set([...furnitureCatalog.map((furniture) => furniture.image), ...posterImagePool])
	];
	const foodRestockDelay = 60_000;
	const furnitureRestockDelay = 30_000;
	const droppingFrameCount = 11;
	const furnitureGridSize = 10;
	const furniturePlacementFadeDuration = 620;
	const createFurnitureStock = () => {
		const shuffledFurniture = [...furnitureCatalog];
		for (let index = shuffledFurniture.length - 1; index > 0; index -= 1) {
			const swapIndex = Math.floor(Math.random() * (index + 1));
			[shuffledFurniture[index], shuffledFurniture[swapIndex]] = [
				shuffledFurniture[swapIndex],
				shuffledFurniture[index]
			];
		}
		return shuffledFurniture.slice(0, 3);
	};
	/** @param {({ id: string, name: string, price: number, image: string, width: number, height: number, layer: 'poster' | 'furniture' } | null)[]} slots */
	const restockFurnitureSlots = (slots) => {
		const stockedIds = new Set(
			slots.filter((furniture) => furniture !== null).map((furniture) => furniture.id)
		);
		const shuffledFurniture = [...furnitureCatalog];
		for (let index = shuffledFurniture.length - 1; index > 0; index -= 1) {
			const swapIndex = Math.floor(Math.random() * (index + 1));
			[shuffledFurniture[index], shuffledFurniture[swapIndex]] = [
				shuffledFurniture[swapIndex],
				shuffledFurniture[index]
			];
		}

		return slots.map((furniture) => {
			if (furniture) return furniture;
			const replacement = shuffledFurniture.find((item) => !stockedIds.has(item.id));
			if (!replacement) throw new Error('No unused furniture items are available to restock.');
			stockedIds.add(replacement.id);
			return replacement;
		});
	};

	let hunger = $state(100);
	let eating = $state(false);
	let barking = $state(false);
	let barkRequested = $state(false);
	let currency = $state(100);
	let isGrown = $state(false);
	let menuOpen = $state(false);
	/** @type {'food' | 'building'} */
	let activeShop = $state('food');
	/** @type {{ id: string, name: string, price: number, image: string, width: number, height: number, layer: 'poster' | 'furniture' } | null} */
	let pendingFurniturePlacement = $state(null);
	/** @type {{ x: number, y: number } | null} */
	let placementPreview = $state(null);
	/** @type {{ x: number, y: number, width: number, height: number } | null} */
	let dropping = $state(null);
	/** @type {({ id: string, name: string, price: number, image: string } | null)[]} */
	let foodSlots = $state([foods[0], foods[1], foods[2]]);
	/** @type {({ id: string, name: string, price: number, image: string, width: number, height: number, layer: 'poster' | 'furniture' } | null)[]} */
	let furnitureSlots = $state(createFurnitureStock());
	/** @type {(number | undefined)[]} */
	let foodRestockAt = $state([]);
	/** @type {number | undefined} */
	let furnitureRestockAt = $state(undefined);
	/** @type {PlacedFurniture[]} */
	let placedFurniture = $state([]);
	let restockNow = $state(Date.now());
	/** @type {(number | undefined)[]} */
	let restockTimers = [];
	/** @type {number | undefined} */
	let furnitureRestockTimer;

	function toggleFoodMenu() {
		if (menuOpen && activeShop === 'food') {
			menuOpen = false;
			return;
		}

		activeShop = 'food';
		menuOpen = true;
	}

	function toggleBuildingMenu() {
		if (menuOpen && activeShop === 'building') {
			menuOpen = false;
			return;
		}

		activeShop = 'building';
		menuOpen = true;
	}

	/** @param {MouseEvent} event */
	function cleanDropping(event) {
		const drop = dropping;
		if (!drop) return;

		const rect = canvas.getBoundingClientRect();
		const x = ((event.clientX - rect.left - canvas.clientLeft) / canvas.clientWidth) * canvas.width;
		const y = ((event.clientY - rect.top - canvas.clientTop) / canvas.clientHeight) * canvas.height;
		if (x < drop.x || x > drop.x + drop.width || y < drop.y || y > drop.y + drop.height) return;

		dropping = null;
		currency += 10;
	}

	/**
	 * @param {HTMLElement} node
	 * @param {string | number} value
	 */
	function autoScrollText(node, value) {
		/** @type {number | undefined} */
		let timerId;
		let direction = 1;
		let pauseUntil = 0;
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const panel = node.closest('.shop-panel');
		const layout = panel?.parentElement;

		const advance = () => {
			const maxScroll = node.scrollWidth - node.clientWidth;
			if (
				!panel ||
				maxScroll <= 1 ||
				reducedMotion ||
				getComputedStyle(panel).visibility !== 'visible'
			) {
				if (timerId !== undefined) window.clearInterval(timerId);
				timerId = undefined;
				return;
			}

			if (node.matches(':hover, :focus-within')) {
				return;
			}

			const now = performance.now();
			if (now >= pauseUntil) {
				node.scrollLeft += direction;
				if (node.scrollLeft >= maxScroll) {
					node.scrollLeft = maxScroll;
					direction = -1;
					pauseUntil = now + 900;
				} else if (node.scrollLeft <= 0) {
					node.scrollLeft = 0;
					direction = 1;
					pauseUntil = now + 900;
				}
			}
		};

		const refresh = () => {
			if (timerId !== undefined) window.clearInterval(timerId);
			timerId = undefined;
			node.scrollLeft = 0;
			direction = 1;
			if (
				!reducedMotion &&
				panel &&
				getComputedStyle(panel).visibility === 'visible' &&
				node.scrollWidth > node.clientWidth + 1
			) {
				pauseUntil = performance.now() + 700;
				timerId = window.setInterval(advance, 50);
			}
		};

		const resizeObserver = new ResizeObserver(refresh);
		const classObserver = layout ? new MutationObserver(refresh) : undefined;
		const contentObserver = new MutationObserver(refresh);
		resizeObserver.observe(node);
		contentObserver.observe(node, { childList: true, characterData: true, subtree: true });
		if (classObserver && layout) {
			classObserver.observe(layout, { attributes: true, attributeFilter: ['class'] });
		}
		refresh();

		return {
			update: refresh,
			destroy() {
				if (timerId !== undefined) window.clearInterval(timerId);
				resizeObserver.disconnect();
				classObserver?.disconnect();
				contentObserver.disconnect();
			}
		};
	}

	/** @param {number} slotIndex */
	function checkoutFood(slotIndex) {
		const food = foodSlots[slotIndex];
		if (!food || hunger >= 100 || eating || barking || currency < food.price) return;

		currency -= food.price;
		eating = true;
		foodSlots[slotIndex] = null;
		foodRestockAt[slotIndex] = Date.now() + foodRestockDelay;
		restockTimers[slotIndex] = window.setTimeout(() => {
			const stockedFoodIds = new Set(
				foodSlots.filter((slotFood) => slotFood !== null).map((slotFood) => slotFood.id)
			);
			const availableFoods = foods.filter((nextFood) => !stockedFoodIds.has(nextFood.id));
			const choices = availableFoods.length ? availableFoods : foods;
			foodSlots[slotIndex] = choices[Math.floor(Math.random() * choices.length)];
			foodRestockAt[slotIndex] = undefined;
			restockTimers[slotIndex] = undefined;
		}, foodRestockDelay);
	}

	/** @param {number} slotIndex */
	function checkoutFurniture(slotIndex) {
		const furniture = furnitureSlots[slotIndex];
		if (!furniture || pendingFurniturePlacement || currency < furniture.price) return;

		currency -= furniture.price;
		pendingFurniturePlacement =
			furniture.id === 'poster'
				? {
						...furniture,
						image: posterImagePool[Math.floor(Math.random() * posterImagePool.length)]
					}
				: furniture;
		placementPreview = {
			x: Math.round(((canvas.width - furniture.width) / 2) / furnitureGridSize) * furnitureGridSize,
			y:
				furniture.layer === 'poster'
					? Math.round(((canvas.height - furniture.height) / 2) / furnitureGridSize) *
						furnitureGridSize
					: canvas.height - furniture.height
		};
		furnitureSlots[slotIndex] = null;

		if (furnitureRestockTimer === undefined) {
			restockNow = Date.now();
			furnitureRestockAt = restockNow + furnitureRestockDelay;
			furnitureRestockTimer = window.setTimeout(() => {
				furnitureSlots = restockFurnitureSlots(furnitureSlots);
				furnitureRestockAt = undefined;
				furnitureRestockTimer = undefined;
			}, furnitureRestockDelay);
		}
	}

	/** @param {MouseEvent | PointerEvent} event @param {{ width: number, height: number, layer: 'poster' | 'furniture' }} furniture */
	function getFurniturePlacement(event, furniture) {
		const rect = canvas.getBoundingClientRect();
		const clickX =
			((event.clientX - rect.left - canvas.clientLeft) / canvas.clientWidth) * canvas.width;
		const clickY =
			((event.clientY - rect.top - canvas.clientTop) / canvas.clientHeight) * canvas.height;
		const snappedX =
			Math.round((clickX - furniture.width / 2) / furnitureGridSize) * furnitureGridSize;
		const snappedY =
			Math.round((clickY - furniture.height / 2) / furnitureGridSize) * furnitureGridSize;

		return {
			x: Math.max(0, Math.min(canvas.width - furniture.width, snappedX)),
			y:
				furniture.layer === 'poster'
					? Math.max(0, Math.min(canvas.height - furniture.height, snappedY))
					: canvas.height - furniture.height
		};
	}

	/** @param {PointerEvent} event */
	function updatePlacementPreview(event) {
		if (!pendingFurniturePlacement) return;
		placementPreview = getFurniturePlacement(event, pendingFurniturePlacement);
	}

	function clearPlacementPreview() {
		placementPreview = null;
	}

	/** @param {MouseEvent} event */
	function handleCanvasClick(event) {
		if (pendingFurniturePlacement) {
			const furniture = pendingFurniturePlacement;
			const position = getFurniturePlacement(event, furniture);
			placedFurniture.push({
				id: furniture.id,
				...position,
				width: furniture.width,
				height: furniture.height,
				image: furniture.image,
				layer: furniture.layer,
				placedAt: performance.now()
			});
			pendingFurniturePlacement = null;
			placementPreview = null;
			return;
		}

		cleanDropping(event);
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
				: Math.max(0, hunger - elapsedSeconds);
		}, 100);
		const restockClockTimer = window.setInterval(() => {
			restockNow = Date.now();
		}, 1000);
		const context = canvas.getContext('2d');

		if (!context) {
			window.clearInterval(hungerTimer);
			window.clearInterval(restockClockTimer);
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
		const sittingSprite = new Image();
		const barkSheet = new Image();
		const droppingsSheet = new Image();
		/** @type {Map<string, HTMLImageElement>} */
		const furnitureSprites = new Map();
		for (const imageUrl of furnitureImageUrls) {
			const sprite = new Image();
			sprite.onerror = () => {
				console.error(`Failed to load furniture sprite: ${imageUrl}`);
			};
			sprite.src = imageUrl;
			furnitureSprites.set(imageUrl, sprite);
		}
		const barkAudioUrls = [barkOneUrl, barkTwoUrl, barkThreeUrl];
		const barkSounds = barkAudioUrls.map((url) => {
			const sound = new Audio(url);
			sound.preload = 'auto';
			sound.addEventListener('error', () => {
				console.error(`Failed to load bark sound: ${url}`);
			});
			sound.load();
			return sound;
		});
		const frameWidth = 160;
		const frameHeight = 240;
		/** @type {'idle' | 'walking' | 'sitting' | 'barking'} */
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
		let barkFrame = 0;
		let barkFrameTime = 0;
		let droppingFrame = 0;
		let droppingFrameTime = 0;
		let wasEating = false;
		/** @type {HTMLAudioElement | undefined} */
		let activeBarkSound;
		let x = (canvas.width - frameWidth) / 2;
		let direction = Math.random() < 0.5 ? -1 : 1;
		/** @type {PlacedFurniture | null} */
		let chairTarget = null;
		/** @type {PlacedFurniture | null} */
		let sittingChair = null;
		let started = false;
		/** @type {number | undefined} */
		let frameId;
		const growthTimer = window.setTimeout(() => {
			isGrown = true;
			walkFrame = 0;
			frameTime = 0;
		}, 30_000);
		const idleDuration = () =>
			states.idle.minDuration + Math.random() * (states.idle.maxDuration - states.idle.minDuration);
		const sittingDuration = () => 3000 + Math.random() * 4000;
		const chairSeatOffsetY = 60;
		const finishBarking = () => {
			if (state !== 'barking') return;
			if (activeBarkSound) {
				activeBarkSound.onended = null;
				activeBarkSound.pause();
				activeBarkSound.currentTime = 0;
				activeBarkSound = undefined;
			}
			barking = false;
			state = 'idle';
			stateTime = idleDuration();
			idleFrame = 0;
			idleFrameTime = 0;
			barkFrame = 0;
			barkFrameTime = 0;
		};
		const startBarking = () => {
			state = 'barking';
			barking = true;
			stateTime = 1000;
			barkFrame = 0;
			barkFrameTime = 0;

			const soundIndex = Math.floor(Math.random() * barkSounds.length);
			const sound = barkSounds[soundIndex];
			activeBarkSound = sound;
			sound.currentTime = 0;
			sound.onended = finishBarking;
			const updateDuration = () => {
				if (
					state === 'barking' &&
					activeBarkSound === sound &&
					Number.isFinite(sound.duration)
				) {
					stateTime = Math.max(400, sound.duration * 1000);
				}
			};
			if (Number.isFinite(sound.duration)) {
				updateDuration();
			} else {
				sound.addEventListener('loadedmetadata', updateDuration, { once: true });
			}
			sound.play().catch((error) => {
				console.error(`Failed to play bark sound: ${barkAudioUrls[soundIndex]}`, error);
			});
		};

		const spawnDropping = () => {
			if (dropping !== null || !droppingsSheet.complete || !droppingsSheet.naturalWidth) return;

			const dropWidth = 72;
			const sourceFrameWidth = droppingsSheet.naturalWidth / droppingFrameCount;
			const dropHeight = (dropWidth * droppingsSheet.naturalHeight) / sourceFrameWidth;
			const dropX = Math.max(
				0,
				Math.min(
					canvas.width - dropWidth,
					x + (direction > 0 ? frameWidth + 4 : -dropWidth - 4)
				)
			);
			dropping = {
				x: dropX,
				y: canvas.height - dropHeight,
				width: dropWidth,
				height: dropHeight
			};
			hunger = Math.floor(hunger / 2);
			droppingFrame = 0;
			droppingFrameTime = 0;
		};

		const nextState = () => {
			if (state === 'sitting') {
				state = 'idle';
				stateTime = idleDuration();
				sittingChair = null;
				chairTarget = null;
				idleFrame = 0;
				idleFrameTime = 0;
				return;
			}

			const wasWalking = state === 'walking';
			state = state === 'idle' ? 'walking' : 'idle';
			const duration = states[state];
			stateTime =
				duration.minDuration + Math.random() * (duration.maxDuration - duration.minDuration);

			if (
				wasWalking &&
				dropping === null &&
				droppingsSheet.complete &&
				droppingsSheet.naturalWidth &&
				Math.random() < 0.1
			) {
				spawnDropping();
			}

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
				const chairs = placedFurniture.filter((furniture) => furniture.id === 'chair');
				if (chairs.length > 0 && Math.random() < 0.25) {
					chairTarget = chairs[Math.floor(Math.random() * chairs.length)];
					const targetX = Math.max(
						0,
						Math.min(
							canvas.width - frameWidth,
							chairTarget.x + chairTarget.width / 2 - frameWidth / 2
						)
					);
					direction = targetX >= x ? 1 : -1;
				}
				walkFrame = 0;
				frameTime = 0;
			} else {
				chairTarget = null;
				idleFrame = 0;
				idleFrameTime = 0;
			}
		};

		const drawPet = () => {
			if (
				state === 'sitting' &&
				sittingChair &&
				sittingSprite.complete &&
				sittingSprite.naturalWidth > 0
			) {
				const sitX = sittingChair.x + (sittingChair.width - sittingSprite.naturalWidth) / 2;
				const sitY = sittingChair.y + chairSeatOffsetY - sittingSprite.naturalHeight;
				context.save();
				context.imageSmoothingEnabled = false;
				context.drawImage(sittingSprite, sitX, sitY);
				context.restore();
				return;
			}

			const image =
				state === 'barking'
					? barkSheet
					: eating && isGrown
						? eatSheet
						: state === 'walking'
							? isGrown
								? walkSheet
								: pupWalkSheet
						: isGrown
							? idleSprite
							: pupIdleSprite;
			const sourceX =
				state === 'barking'
					? barkFrame * frameWidth
					: eating && isGrown
						? eatFrame * frameWidth
						: state === 'walking'
							? walkFrame * frameWidth
					: !isGrown && !eating
						? idleFrame * frameWidth
						: 0;
			const y = canvas.height - frameHeight;
			const flipHorizontally =
				eating || state === 'barking' ? false : state === 'walking' ? direction > 0 : direction < 0;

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

		/**
		 * @param {string} imageUrl
		 * @param {number} x
		 * @param {number} y
		 * @param {number} width
		 * @param {number} height
		 * @param {number} opacity
		 */
		const drawFurnitureSprite = (imageUrl, x, y, width, height, opacity) => {
			const sprite = furnitureSprites.get(imageUrl);
			if (!sprite?.complete || sprite.naturalWidth === 0) return;
			context.save();
			context.imageSmoothingEnabled = false;
			context.globalAlpha = opacity;
			context.drawImage(sprite, x, y, width, height);
			context.restore();
		};

		/** @param {'poster' | 'furniture'} layer @param {number} time */
		const drawFurnitureLayer = (layer, time) => {
			for (const furniture of placedFurniture) {
				if (furniture.layer !== layer) continue;
				const fadeProgress = Math.min(
					1,
					Math.max(0, (time - furniture.placedAt) / furniturePlacementFadeDuration)
				);
				drawFurnitureSprite(
					furniture.image,
					furniture.x,
					furniture.y,
					furniture.width,
					furniture.height,
					0.45 + 0.55 * fadeProgress
				);
			}

			if (pendingFurniturePlacement?.layer === layer && placementPreview) {
				drawFurnitureSprite(
					pendingFurniturePlacement.image,
					placementPreview.x,
					placementPreview.y,
					pendingFurniturePlacement.width,
					pendingFurniturePlacement.height,
					0.45
				);
			}
		};

		/** @param {number} time */
		const animate = (time) => {
			if (
				!idleSprite.complete ||
				!idleSprite.naturalWidth ||
				!barkSheet.complete ||
				!barkSheet.naturalWidth ||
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

			if (barkRequested && !eating && state !== 'barking') {
				barkRequested = false;
				startBarking();
			}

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
						startBarking();
					}
				}
			} else {
				wasEating = false;
				if (state !== 'barking' && stateTime <= 0 && !chairTarget) {
					if (state === 'idle' && Math.random() < 0.1) {
						startBarking();
					} else {
						nextState();
					}
				}

				if (state === 'barking') {
					stateTime -= delta * 1000;
					barkFrameTime += delta;
					if (barkFrameTime >= 0.12) {
						const frameCount = Math.floor(barkSheet.naturalWidth / frameWidth);
						barkFrame = (barkFrame + Math.floor(barkFrameTime / 0.12)) % frameCount;
						barkFrameTime %= 0.12;
					}
					if (stateTime <= 0) finishBarking();
				} else {
					stateTime -= delta * 1000;

					if (state === 'walking') {
						if (chairTarget) {
							const targetX = Math.max(
								0,
								Math.min(
									canvas.width - frameWidth,
									chairTarget.x + chairTarget.width / 2 - frameWidth / 2
								)
							);
							const distance = targetX - x;
							const step = walkSpeed * delta;
							if (Math.abs(distance) <= step) {
								x = targetX;
								sittingChair = chairTarget;
								chairTarget = null;
								state = 'sitting';
								stateTime = sittingDuration();
								walkFrame = 0;
								frameTime = 0;
							} else {
								direction = distance > 0 ? 1 : -1;
								x += direction * step;
							}
						} else {
							x += direction * walkSpeed * delta;
						}
						frameTime += delta;
						if (frameTime >= 0.12) {
							const frameCount = Math.floor(walkSheet.naturalWidth / frameWidth);
							walkFrame = (walkFrame + Math.floor(frameTime / 0.12)) % frameCount;
							frameTime %= 0.12;
						}
						if (!sittingChair && (x <= 0 || x >= canvas.width - frameWidth)) {
							x = Math.max(0, Math.min(canvas.width - frameWidth, x));
							if (!chairTarget) direction *= -1;
						}
					} else if (!isGrown && state === 'idle') {
						idleFrameTime += delta;
						if (idleFrameTime >= 0.3) {
							const frameCount = Math.floor(pupIdleSprite.naturalWidth / frameWidth);
							idleFrame = (idleFrame + Math.floor(idleFrameTime / 0.3)) % frameCount;
							idleFrameTime %= 0.3;
						}
					}
				}
			}

			context.clearRect(0, 0, canvas.width, canvas.height);
			drawFurnitureLayer('poster', time);
			drawFurnitureLayer('furniture', time);

			if (dropping && droppingsSheet.complete && droppingsSheet.naturalWidth > 0) {
				const sourceFrameWidth = droppingsSheet.naturalWidth / droppingFrameCount;
				const frameDuration = 0.12;
				droppingFrameTime += delta;
				if (droppingFrameTime >= frameDuration) {
					droppingFrame = (droppingFrame + Math.floor(droppingFrameTime / frameDuration)) % droppingFrameCount;
					droppingFrameTime %= frameDuration;
				}
				const sourceFrameX = droppingFrame * sourceFrameWidth;
				context.drawImage(
					droppingsSheet,
					sourceFrameX,
					0,
					sourceFrameWidth,
					droppingsSheet.naturalHeight,
					dropping.x,
					dropping.y,
					dropping.width,
					dropping.height
				);
			}
			drawPet();
			if (hunger < 20 && hungrySprite.complete && hungrySprite.naturalWidth > 0) {
				const alertWidth = 80;
				const alertHeight = (alertWidth * hungrySprite.naturalHeight) / hungrySprite.naturalWidth;
				const sittingPoseChair =
					state === 'sitting' && sittingChair && sittingSprite.complete && sittingSprite.naturalWidth > 0
						? sittingChair
						: null;
				context.drawImage(
					hungrySprite,
					sittingPoseChair
						? sittingPoseChair.x + (sittingPoseChair.width - alertWidth) / 2
						: x + (frameWidth - alertWidth) / 2,
					sittingPoseChair
						? sittingPoseChair.y + chairSeatOffsetY - sittingSprite.naturalHeight - alertHeight
						: canvas.height - frameHeight - alertHeight,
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
				!pupWalkSheet.complete ||
				!barkSheet.complete ||
				!barkSheet.naturalWidth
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
		barkSheet.onerror = () => {
			console.error(`Failed to load pet barking sprite sheet: ${barkSheetUrl}`);
		};
		droppingsSheet.onerror = () => {
			console.error(`Failed to load pet droppings sprite sheet: ${droppingsSheetUrl}`);
		};
		sittingSprite.onerror = () => {
			console.error(`Failed to load pet sitting sprite: ${sittingSpriteUrl}`);
		};
		hungrySprite.onerror = () => {
			console.error(`Failed to load hunger alert sprite: ${hungrySpriteUrl}`);
		};
		idleSprite.onload = startAnimation;
		eatSheet.onload = startAnimation;
		walkSheet.onload = startAnimation;
		pupIdleSprite.onload = startAnimation;
		pupWalkSheet.onload = startAnimation;
		barkSheet.onload = startAnimation;
		idleSprite.src = idleSpriteUrl;
		eatSheet.src = eatSheetUrl;
		walkSheet.src = walkSheetUrl;
		pupIdleSprite.src = pupIdleSpriteUrl;
		pupWalkSheet.src = pupWalkSheetUrl;
		barkSheet.src = barkSheetUrl;
		droppingsSheet.src = droppingsSheetUrl;
		sittingSprite.src = sittingSpriteUrl;
		hungrySprite.src = hungrySpriteUrl;

		return () => {
			window.clearInterval(hungerTimer);
			window.clearInterval(restockClockTimer);
			restockTimers.forEach((timer) => {
				if (timer !== undefined) window.clearTimeout(timer);
			});
			if (furnitureRestockTimer !== undefined) window.clearTimeout(furnitureRestockTimer);
			window.clearTimeout(growthTimer);
			barkSounds.forEach((sound) => {
				sound.onended = null;
				sound.pause();
			});
			if (frameId !== undefined) {
				cancelAnimationFrame(frameId);
			}
		};
	});
</script>

<svelte:head>
	<title>WEBPET — Demo</title>
	<meta
		name="description"
		content="Meet your pixel pet in WEBPET, a cozy virtual pet game demo."
	/>
	<meta name="theme-color" content="#f8f8f8" />
</svelte:head>

<section
	class:shop-open={menuOpen}
	class:build-shop-open={menuOpen && activeShop === 'building'}
	class="game-layout"
>
	<aside
		class:building-shop-panel={activeShop === 'building'}
		class="shop-panel"
		aria-label={activeShop === 'food' ? 'Bit Bite food menu' : 'Web Interiors furniture menu'}
		aria-hidden={!menuOpen}
		inert={!menuOpen}
	>
		{#if activeShop === 'food'}
		<header class="menu-header">
			<img class="menu-logo" src={bitBiteLogoUrl} alt="Bit Bite" />
		</header>

		{#each foodSlots as food, index}
			<article
				class:empty={!food}
				class:unavailable={Boolean(
					food && (currency < food.price || hunger >= 100 || eating || barking)
				)}
				class="menu-item"
			>
				{#if food}
					<div class="menu-item-info" use:autoScrollText={food.name}>
						<div class="menu-item-name" title={food.name}>{food.name}</div>
					</div>
					<div class="menu-item-art" aria-hidden="true">
						<img src={food.image} alt="" />
					</div>
				{:else}
					<div class="restock-message">
						New food in {Math.max(
							1,
							Math.ceil(((foodRestockAt[index] ?? restockNow) - restockNow) / 1000)
						)}s
					</div>
				{/if}
				<button
					class="checkout-button"
					type="button"
					aria-label={food ? `Buy ${food.name} for ${food.price} coins` : 'Food restocking'}
					disabled={!food || currency < food.price || hunger >= 100 || eating || barking}
					use:autoScrollText={food ? food.price : 'Restocking'}
					onclick={() => checkoutFood(index)}
				>
					{#if food}
						<span class="food-price">
							<img src={currencySpriteUrl} alt="" />
							<span>{food.price}</span>
						</span>
					{:else}
						Restocking
					{/if}
				</button>
			</article>
		{/each}

		<div class="mobile-shop">
			<div class="mobile-shop-art">
				{#each foodSlots as food, index}
					<div
						class:unavailable={Boolean(
							food && (currency < food.price || hunger >= 100 || eating || barking)
						)}
						class="mobile-food-art"
					>
						{#if food}
							<img src={food.image} alt="" />
						{:else}
							<span
								class="mobile-restock-countdown"
								aria-label={`Restock countdown: ${Math.max(
									1,
									Math.ceil(((foodRestockAt[index] ?? restockNow) - restockNow) / 1000)
								)} seconds`}
							>
								{Math.max(
									1,
									Math.ceil(((foodRestockAt[index] ?? restockNow) - restockNow) / 1000)
								)}s
							</span>
						{/if}
					</div>
				{/each}
			</div>
			<div class="mobile-shop-prices" role="group" aria-label="Food purchases">
				{#each foodSlots as food, index}
					<button
						class="checkout-button"
						type="button"
						aria-label={food ? `Buy ${food.name} for ${food.price} coins` : 'Food restocking'}
						disabled={!food || currency < food.price || hunger >= 100 || eating || barking}
						use:autoScrollText={food ? food.price : 'Restocking'}
						onclick={() => checkoutFood(index)}
					>
						{#if food}
							<span class="food-price">
								<img src={currencySpriteUrl} alt="" />
								<span>{food.price}</span>
							</span>
						{:else}
							Restocking
						{/if}
					</button>
				{/each}
			</div>
		</div>
		{:else}
			<header class="menu-header">
				<img class="menu-logo" src={webInteriorsLogoUrl} alt="Web Interiors" />
			</header>

			{#each furnitureSlots as furniture, index}
				<article
					class:empty={!furniture}
					class:unavailable={Boolean(
						furniture && (currency < furniture.price || pendingFurniturePlacement)
					)}
					class="menu-item"
				>
					{#if furniture}
						<div class="menu-item-info" use:autoScrollText={furniture.name}>
							<div class="menu-item-name" title={furniture.name}>{furniture.name}</div>
						</div>
						<div class="menu-item-art" aria-hidden="true">
							<img src={furniture.image} alt="" />
						</div>
					{:else}
						<div class="restock-message">
							Sold out
						</div>
					{/if}
					<button
						class="checkout-button"
						type="button"
						aria-label={furniture
							? `Buy ${furniture.name} for ${furniture.price} coins`
							: 'Furniture restocking'}
						disabled={!furniture || currency < furniture.price || Boolean(pendingFurniturePlacement)}
						use:autoScrollText={furniture ? furniture.price : 'Restocking'}
						onclick={() => checkoutFurniture(index)}
					>
						{#if furniture}
							<span class="food-price">
								<img src={currencySpriteUrl} alt="" />
								<span>{furniture.price}</span>
							</span>
						{:else}
							Restocking
						{/if}
					</button>
				</article>
			{/each}
			{#if furnitureRestockAt !== undefined}
				<div class="furniture-restock-footer" aria-live="polite">
					Next furnishings in {Math.max(
						1,
						Math.ceil((furnitureRestockAt - restockNow) / 1000)
					)} secs
				</div>
			{/if}

			<div class="mobile-shop building-mobile-shop">
				<div class="mobile-shop-art">
					{#each furnitureSlots as furniture, index}
						<div
							class:unavailable={Boolean(
								furniture && (currency < furniture.price || pendingFurniturePlacement)
							)}
							class="mobile-food-art"
						>
							{#if furniture}
								<img src={furniture.image} alt="" />
							{/if}
						</div>
					{/each}
				</div>
				<div class="mobile-shop-prices" role="group" aria-label="Furniture purchases">
					{#each furnitureSlots as furniture, index}
						<button
							class="checkout-button"
							type="button"
							aria-label={furniture
								? `Buy ${furniture.name} for ${furniture.price} coins`
								: furnitureRestockAt !== undefined
									? `Next furnishings in ${Math.max(
											1,
											Math.ceil((furnitureRestockAt - restockNow) / 1000)
										)} secs`
									: 'Furniture restocking'}
							disabled={!furniture || currency < furniture.price || Boolean(pendingFurniturePlacement)}
							use:autoScrollText={
								furniture
									? furniture.price
									: furnitureRestockAt !== undefined
										? `Next furnishings in ${Math.max(
												1,
												Math.ceil((furnitureRestockAt - restockNow) / 1000)
											)} secs`
										: 'Restocking'
							}
							onclick={() => checkoutFurniture(index)}
						>
							{#if furniture}
								<span class="food-price">
									<img src={currencySpriteUrl} alt="" />
									<span>{furniture.price}</span>
								</span>
							{:else if furnitureRestockAt !== undefined}
								Next furnishings in {Math.max(
									1,
									Math.ceil((furnitureRestockAt - restockNow) / 1000)
								)} secs
							{:else}
								Restocking
							{/if}
						</button>
					{/each}
				</div>
			</div>
		{/if}
	</aside>

	<div class="game">
		<div class="needs" aria-label="Pet needs">
			<div class="need">
				<img class="need-icon" src={hungerIconUrl} alt="" />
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
				<img class="need-icon" src={energyIconUrl} alt="" />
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
				aria-label={pendingFurniturePlacement
					? `Click the canvas to place ${pendingFurniturePlacement.name}.`
					: dropping
						? 'Pet canvas. Click the droppings to clean them and earn 10 coins.'
						: 'A pet NPC who wanders along the bottom of the canvas.'}
				style:cursor={pendingFurniturePlacement ? 'crosshair' : dropping ? 'pointer' : 'default'}
				onpointermove={updatePlacementPreview}
				onpointerleave={clearPlacementPreview}
				onclick={handleCanvasClick}
			>
				Pet NPC
			</canvas>
		</div>

		<nav class="actions" aria-label="Pet actions">
			<button
				class="action-button"
				type="button"
				aria-label="Open food menu"
				aria-expanded={menuOpen && activeShop === 'food'}
				onclick={toggleFoodMenu}
			>
				<img src={actionSpriteOne} alt="" />
			</button>
			<button
				class="action-button"
				type="button"
				aria-label="Open building menu"
				aria-expanded={menuOpen && activeShop === 'building'}
				onclick={toggleBuildingMenu}
			>
				<img src={actionSpriteTwo} alt="" />
			</button>
			<button
				class="action-button"
				type="button"
				aria-label="Ask your pet to bark"
				disabled={eating || barking}
				onclick={() => (barkRequested = true)}
			>
				<img src={actionSpriteThree} alt="" />
			</button>
			<button class="action-button" type="button" aria-label="Empty action slot 4" disabled></button>
		</nav>
	</div>
</section>

<style>
	.game-layout {
		position: relative;
		display: flex;
		align-items: flex-start;
		gap: 18px;
	}

	.game {
		width: min(1000px, calc(100vw - 32px), max(240px, calc((100vh - 166px) * 1.04)));
	}

	.game-layout.shop-open .game {
		width: min(
			1000px,
			calc(100vw - 430px),
			max(240px, calc((100vh - 166px) * 1.04))
		);
	}

	.shop-panel {
		z-index: 5;
		flex: 0 0 380px;
		width: 380px;
		max-width: 380px;
		min-width: 0;
		margin-left: -398px;
		overflow: hidden;
		border: 5px solid #111;
		background: #fff;
		display: grid;
		align-content: start;
		gap: 12px;
		padding: 0 16px 16px;
		opacity: 0;
		pointer-events: none;
		visibility: hidden;
		transition:
			margin-left 620ms cubic-bezier(0.4, 0, 0.2, 1),
			opacity 480ms ease,
			transform 620ms cubic-bezier(0.4, 0, 0.2, 1),
			visibility 0s linear 620ms;
	}

	.mobile-shop {
		display: none;
	}

	.game-layout.shop-open .shop-panel {
		margin-left: 0;
		opacity: 1;
		pointer-events: auto;
		visibility: visible;
		transition:
			margin-left 620ms cubic-bezier(0.4, 0, 0.2, 1),
			opacity 480ms ease,
			transform 620ms cubic-bezier(0.4, 0, 0.2, 1),
			visibility 0s;
	}

	.menu-header {
		position: relative;
		display: grid;
		height: 150px;
		margin: 0 -16px;
		place-items: center;
		background: #ec8200;
	}

	.menu-header::after {
		content: '';
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		height: 48%;
		background: #fff;
		border-top: 5px solid #111;
	}

	.building-shop-panel .menu-header {
		background: #ffffff;
	}

	.building-shop-panel .menu-header::after {
		display: none;
	}

	.menu-logo {
		position: relative;
		z-index: 1;
		width: 210px;
		height: 138px;
		margin-top: 18px;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.building-shop-panel .menu-logo {
		width: min(320px, calc(100% - 32px));
		height: 100%;
		margin-top: 0;
	}

	.menu-item {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 92px;
		grid-template-rows: 76px 64px;
		border: 5px solid #111;
		background: #fff;
	}

	.menu-item-info {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 8px;
		min-width: 0;
		overflow-x: auto;
		overflow-y: hidden;
		padding: 0 14px;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
	}

	.menu-item-name {
		flex: 0 0 max-content;
		overflow: visible;
		font-size: clamp(34px, 3.4vw, 44px);
		line-height: 1;
		white-space: nowrap;
	}

	.menu-item-art {
		display: grid;
		place-items: center;
		background: #fff;
		grid-column: 2;
		grid-row: 1;
	}

	.menu-item-art img {
		width: 72px;
		height: 72px;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.restock-message {
		display: grid;
		grid-column: 1 / -1;
		grid-row: 1;
		padding: 8px;
		place-items: center;
		font-size: 30px;
		line-height: 1;
		text-align: center;
	}

	.furniture-restock-footer {
		display: grid;
		min-height: 44px;
		padding: 4px 8px;
		place-items: center;
		background: #111;
		color: #fff;
		font-size: 30px;
		line-height: 1;
		text-align: center;
	}

	.checkout-button {
		display: flex;
		grid-column: 1 / -1;
		align-items: center;
		justify-content: center;
		gap: 10px;
		border: 0;
		border-top: 5px solid #111;
		border-radius: 0;
		background: #111;
		color: #fff;
		font-family: 'Handjet Variable', sans-serif;
		font-size: 40px;
		line-height: 1;
		cursor: pointer;
		overflow-x: auto;
		overflow-y: hidden;
		overscroll-behavior-x: contain;
		scrollbar-width: none;
	}

	.food-price {
		display: flex;
		flex: 0 0 max-content;
		align-items: center;
		justify-content: center;
		gap: 10px;
		min-width: 100%;
		white-space: nowrap;
	}

	.menu-item-info::-webkit-scrollbar,
	.checkout-button::-webkit-scrollbar {
		display: none;
	}

	.checkout-button:not(:disabled):hover {
		background: #333;
	}

	.checkout-button:disabled {
		background: #111;
		opacity: 0.55;
		cursor: default;
	}

	.checkout-button img {
		width: 56px;
		height: auto;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.needs {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 8px;
		margin-bottom: 16px;
	}

	.need {
		display: grid;
		grid-template-columns: 50px minmax(0, 1fr);
		align-items: center;
		gap: 12px;
		min-width: 0;
	}

	.need-icon {
		display: block;
		width: 50px;
		height: 50px;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.need-bar {
		height: 50px;
		min-width: 0;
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
		border: 5px solid #111;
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
		font-size: clamp(28px, 4vw, 48px);
		font-weight: 500;
		line-height: 1;
	}

	.currency img {
		width: clamp(40px, 5.2vw, 80px);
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

	@media (max-height: 700px) {
		.menu-header {
			height: 112px;
		}

		.menu-logo {
			width: 176px;
			height: 104px;
		}

		.shop-panel {
			gap: 8px;
			padding: 0 10px 10px;
		}

		.menu-header {
			margin: 0 -10px;
		}

		.menu-item {
			grid-template-rows: 62px 44px;
		}

		.menu-item-name {
			font-size: 34px;
		}

		.menu-item-art img {
			width: 56px;
			height: 56px;
		}

		.checkout-button {
			font-size: 34px;
		}

		.checkout-button img {
			width: 48px;
		}
	}

	@media (max-width: 520px) {
		.menu-item {
			grid-template-columns: minmax(0, 1fr) 72px;
			grid-template-rows: 62px 44px;
		}

		.menu-item-info {
			padding: 0 8px;
		}

		.menu-item-name {
			font-size: 30px;
		}

		.menu-item-art img {
			width: 44px;
			height: 44px;
		}

		.checkout-button img {
			width: 48px;
		}
	}

	@media (max-width: 520px) {
		.need {
			grid-template-columns: 42px minmax(0, 1fr);
			gap: 8px;
		}

		.need-icon {
			width: 42px;
			height: 42px;
		}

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

	@media (max-width: 700px) {
		.game-layout.shop-open {
			display: block;
			--mobile-game-width: min(
				1000px,
				calc(100vw - 32px),
				max(240px, calc((100vh - 166px) * 1.04))
			);
			--mobile-shop-art-height: clamp(
				56px,
				calc((var(--mobile-game-width) - 12px) / 4),
				160px
			);
			--mobile-shop-price-height: clamp(36px, 10vw, 46px);
			--mobile-shop-price-gap: 4px;
			width: var(--mobile-game-width);
			padding-bottom: calc(var(--mobile-shop-price-height) + var(--mobile-shop-price-gap));
		}

		.game-layout.shop-open .game {
			width: 100%;
		}

		.game-layout.shop-open .actions {
			grid-template-columns: minmax(0, 1fr) minmax(0, 3fr);
			grid-template-rows: var(--mobile-shop-art-height);
			gap: 12px;
			margin-top: 12px;
		}

		.game-layout.shop-open:not(.build-shop-open) .action-button:not(:first-child),
		.game-layout.build-shop-open .action-button:not(:nth-child(2)) {
			display: none;
		}

		.game-layout.shop-open .action-button:first-child {
			width: 100%;
			height: auto;
			aspect-ratio: 1;
			align-self: center;
			padding: 8px;
		}

		.game-layout.build-shop-open .action-button:nth-child(2) {
			display: grid;
			grid-column: 1;
			width: 100%;
			height: auto;
			aspect-ratio: 1;
			align-self: center;
			padding: 8px;
		}

		.shop-panel,
		.game-layout.shop-open .shop-panel {
			position: absolute;
			top: auto;
			right: auto;
			bottom: 0;
			left: calc(25% + 9px);
			z-index: 20;
			flex: none;
			width: calc(75% - 9px);
			max-width: none;
			height: clamp(56px, calc(25vw - 11px), 160px);
			margin-left: 0;
			padding: 0;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: minmax(0, 1fr);
			align-content: stretch;
			align-items: stretch;
			column-gap: 0;
			row-gap: 0;
			border: 0;
			background: transparent;
			overflow: visible;
			opacity: 1;
			pointer-events: none;
			transition: none;
			transform: none;
		}

		.game-layout.shop-open .shop-panel {
			top: calc(
				100% - var(--mobile-shop-art-height) - var(--mobile-shop-price-height) -
					var(--mobile-shop-price-gap)
			);
			bottom: auto;
			height: calc(
				var(--mobile-shop-art-height) + var(--mobile-shop-price-height) +
					var(--mobile-shop-price-gap)
			);
			visibility: visible;
			pointer-events: auto;
		}

		.menu-header {
			display: none;
		}

		.shop-panel > .furniture-restock-footer {
			display: none;
		}

		.shop-panel .menu-item {
			display: none;
		}

		.mobile-shop {
			display: grid;
			grid-template-rows: var(--mobile-shop-art-height) var(--mobile-shop-price-height);
			row-gap: var(--mobile-shop-price-gap);
			min-width: 0;
			min-height: 0;
			height: 100%;
		}

		.mobile-shop-art {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			min-width: 0;
			min-height: 0;
			border: 5px solid #111;
			background: #fff;
		}

		.mobile-food-art {
			display: grid;
			min-width: 0;
			min-height: 0;
			place-items: center;
		}

		.mobile-food-art img {
			width: auto;
			height: 70%;
			max-width: 90%;
			max-height: 100%;
			object-fit: contain;
			image-rendering: pixelated;
		}

		.mobile-food-art.unavailable img {
			filter: grayscale(1);
			opacity: 0.55;
		}

		.mobile-shop-prices {
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			min-width: 0;
			min-height: 0;
			background: #111;
		}

		.mobile-shop-prices .checkout-button {
			position: static;
			width: 100%;
			min-width: 0;
			height: 100%;
			grid-column: auto;
			grid-row: auto;
			justify-content: center;
			gap: 4px;
			padding: 0;
			background: #111;
			color: #fff;
			font-size: clamp(18px, 5.5vw, 30px);
			line-height: 1;
		}

		.mobile-shop-prices .food-price {
			width: 100%;
			min-width: 0;
			gap: 4px;
		}

		.mobile-restock-countdown {
			color: #111;
			font-size: clamp(20px, 6vw, 30px);
			font-weight: 600;
			white-space: nowrap;
		}

		.mobile-shop-prices .checkout-button img {
			width: clamp(40px, 6vw, 32px);
		}

		.mobile-shop-prices .checkout-button:disabled {
			background: #111;
		}
	}
</style>

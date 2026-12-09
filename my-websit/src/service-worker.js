import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { asset, resolve } from '$app/paths';
import { self } from '$app/service-worker';

const cacheName = `webpet-${version}`;
const precache = [
	...assets.map(({ path }) => asset(path)),
	...immutable.map(({ path }) => resolve(`/${path.replace(/^\/+/, '')}`)),
	...prerendered.map(({ path }) => resolve(`/${path.replace(/^\/+/, '')}`)),
	resolve('/')
];

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(precache)));
	self.skipWaiting();
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key.startsWith('webpet-') && key !== cacheName)
						.map((key) => caches.delete(key))
				)
			)
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	const request = event.request;
	const url = new URL(request.url);
	if (request.method !== 'GET' || url.origin !== self.location.origin) return;

	if (request.mode === 'navigate') {
		event.respondWith(
			fetch(request)
				.then((response) => {
					if (response.ok) {
						const copy = response.clone();
						caches.open(cacheName).then((cache) => cache.put(request, copy));
					}
					return response;
				})
				.catch(async () => (await caches.match(request)) || (await caches.match(resolve('/')))
			)
		);
		return;
	}

	event.respondWith(
		caches.match(request).then((cached) => {
			if (cached) return cached;
			return fetch(request).then((response) => {
				if (response.ok) {
					const copy = response.clone();
					caches.open(cacheName).then((cache) => cache.put(request, copy));
				}
				return response;
			});
		})
	);
});

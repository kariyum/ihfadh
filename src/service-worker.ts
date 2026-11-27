/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />
import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';

const sw = self as unknown as ServiceWorkerGlobalScope;

// The app may be served from a sub-path (GitHub Pages), so derive the base from the SW scope.
const base = new URL(sw.registration.scope).pathname.replace(/\/$/, '');
const FALLBACK = `${base}/404.html`;

const SHELL_CACHE = `ayah-shell-${version}`;
const ASSET_CACHE = 'ayah-assets-v1';
const AUDIO_CACHE = 'quran-audio-v1';

// Only precache the lightweight app shell during install. The 700+ Quran SVGs (~420 MB)
// are cached on demand in ASSET_CACHE so SW install/update never times out or hits storage limits.
const SHELL_ASSETS = [
	FALLBACK,
	...immutable.map((file) => `${base}/${file.path}`),
	...prerendered.map((page) => `${base}/${page.path}`),
	...assets
		.filter((file) => !file.path.startsWith('hafs-svg/') && !file.path.startsWith('data/'))
		.map((file) => `${base}/${file.path}`)
];
const SHELL_SET = new Set(SHELL_ASSETS);

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(SHELL_CACHE)
			.then((cache) => cache.addAll(SHELL_ASSETS))
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key !== SHELL_CACHE && key !== ASSET_CACHE && key !== AUDIO_CACHE)
						.map((key) => caches.delete(key))
				)
			)
			.then(() => sw.clients.claim())
	);
});

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== location.origin) return;

	// Serve the version-matched app shell from SHELL_CACHE first so resuming from background
	// or offline always boots cleanly with matching JS/CSS chunks and a 200 OK response.
	if (request.mode === 'navigate') {
		event.respondWith(
			caches
				.open(SHELL_CACHE)
				.then((cache) => cache.match(FALLBACK))
				.then((cached) => cached ?? fetch(FALLBACK).catch(() => fetch(request)))
		);
		return;
	}

	if (SHELL_SET.has(url.pathname)) {
		event.respondWith(
			caches
				.open(SHELL_CACHE)
				.then((cache) => cache.match(url.pathname))
				.then((hit) => hit ?? fetch(request))
		);
		return;
	}

	if (url.pathname.startsWith(`${base}/hafs-svg/`) || url.pathname.startsWith(`${base}/data/`)) {
		event.respondWith(
			caches.open(ASSET_CACHE).then(async (cache) => {
				const hit = await cache.match(url.pathname);
				if (hit) return hit;
				const response = await fetch(request);
				if (response.ok) {
					void cache.put(url.pathname, response.clone());
				}
				return response;
			})
		);
	}
});

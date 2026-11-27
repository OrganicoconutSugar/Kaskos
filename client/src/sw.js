import {
  precacheAndRoute,
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
} from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { NetworkFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { clientsClaim } from 'workbox-core';

self.addEventListener('install', () => self.skipWaiting());
clientsClaim();
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/api\//, /^\/uploads\//],
  }),
);
const handlers = new Map();
registerRoute(
  ({ url, request }) =>
    url.origin === self.location.origin &&
    url.pathname.startsWith('/api/') &&
    !url.pathname.startsWith('/api/auth/') &&
    request.headers.has('X-Kaskos-User'),
  async ({ event, request }) => {
    const user = request.headers.get('X-Kaskos-User');
    if (!handlers.has(user))
      handlers.set(
        user,
        new NetworkFirst({
          cacheName: `kaskos-api-${user}`,
          networkTimeoutSeconds: 3,
          plugins: [
            new CacheableResponsePlugin({ statuses: [200] }),
            new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 86400 }),
          ],
        }),
      );
    return handlers.get(user).handle({ event, request });
  },
  'GET',
);
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'CLEAR_PRIVATE_CACHE') {
    handlers.clear();
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(keys.filter((k) => k.startsWith('kaskos-api')).map((k) => caches.delete(k))),
        ),
    );
  }
});

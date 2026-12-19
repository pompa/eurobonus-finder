// API v1: one `api.request` log line per request, open to every origin (GET
// only), ETag for 304 answers, and one hour of caching at the edge and on the device.
import { cache } from 'hono/cache';
import { every } from 'hono/combine';
import { cors } from 'hono/cors';
import { etag } from 'hono/etag';
import { defineMiddleware } from 'void';
import { logger } from 'void/log';

const log = logger.child({ component: 'api' });

const logRequest = defineMiddleware(async (c, next) => {
  const start = performance.now();
  await next();
  log.info('api.request', {
    route: c.req.path,
    market: c.req.query('market'),
    status: c.res.status,
    duration: Math.round(performance.now() - start),
  });
});

export default every(
  logRequest,
  cors({ origin: '*', allowMethods: ['GET'] }),
  etag(),
  // Keeps each response in Cloudflare's cache at that location for an hour, and
  // tells the device not to ask again within the hour.
  cache({ cacheName: 'api-v1', cacheControl: 'public, max-age=3600' }),
);

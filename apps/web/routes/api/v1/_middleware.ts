// API v1: open to every origin, ETag for 304 answers, one hour of caching on
// the device, and one `api.request` log line per request. There is no cache at
// the edge: a Run shows at once.
import { every } from 'hono/combine';
import { cors } from 'hono/cors';
import { etag, RETAINED_304_HEADERS } from 'hono/etag';
import { defineMiddleware } from 'void';
import { logger } from 'void/log';

const log = logger.child({ component: 'api' });

const logAndCache = defineMiddleware(async (c, next) => {
  const start = performance.now();
  await next();
  if (c.res.ok) c.header('Cache-Control', 'max-age=3600');
  log.info('api.request', {
    route: c.req.path,
    market: c.req.query('market'),
    status: c.res.status,
    duration: Math.round(performance.now() - start),
  });
});

export default every(
  // A script on another origin may read the ETag: the extension uses it as the list's version.
  cors({ origin: '*', allowMethods: ['GET'], exposeHeaders: ['ETag'] }),
  // A 304 keeps the CORS headers, or a browser blocks it.
  etag({
    retainedHeaders: [
      ...RETAINED_304_HEADERS,
      'access-control-allow-origin',
      'access-control-expose-headers',
    ],
  }),
  logAndCache,
);

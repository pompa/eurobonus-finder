// API v1: one `api.request` log line per request, open to every origin (GET
// only), ETag for 304 answers, and one hour of caching on the device. There is
// no cache at the edge: a Run shows at once.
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

const cacheOnDevice = defineMiddleware(async (c, next) => {
  await next();
  if (c.res.ok) c.header('Cache-Control', 'max-age=3600');
});

export default every(
  logRequest,
  cors({ origin: '*', allowMethods: ['GET'] }),
  etag(),
  cacheOnDevice,
);

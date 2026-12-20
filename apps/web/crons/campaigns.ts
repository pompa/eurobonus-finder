// Starts the Campaigns workflow each night. The id comes from the scheduled
// time, so a double fire starts one instance.
import { defineScheduled } from 'void';
import { logger } from 'void/log';
import Campaigns from '../workflows/campaigns';

export const cron = '0 3 * * *';

export default defineScheduled(async (controller) => {
  const date = new Date(controller.scheduledTime).toISOString().slice(0, 10);
  const log = logger.child({ component: 'cron.campaigns', instanceId: `campaigns-${date}` });
  try {
    await Campaigns.create({ id: `campaigns-${date}`, params: {} });
    log.info('run.requested');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // Cloudflare's code for a second fire: an instance with this id exists already.
    if (message.includes('instance.already_exists')) {
      log.warn('run.not_started', { error: message });
      return;
    }
    log.error('run.failed', { error: message });
    throw error;
  }
});

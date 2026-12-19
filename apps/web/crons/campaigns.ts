// Starts the Campaigns workflow each night. The id comes from the scheduled
// time, so a double fire starts one instance.
import { defineScheduled } from "void";
import { logger } from "void/log";
import Campaigns from "../workflows/campaigns";

export const cron = "0 3 * * *";

export default defineScheduled(async (controller) => {
  const id = `campaigns-${new Date(controller.scheduledTime).toISOString().slice(0, 10)}`;
  const log = logger.child({ component: "cron.campaigns", instanceId: id });
  try {
    await Campaigns.create({ id, params: {} });
    log.info("run.requested");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // An instance with this id exists already: this is the second fire.
    if (/exist/i.test(message)) return log.warn("run.not_started", { error: message });
    log.error("run.failed", { error: message });
    throw error;
  }
});

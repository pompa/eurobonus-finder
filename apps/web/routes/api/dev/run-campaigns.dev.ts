// Development only. POST starts a Run of the Campaigns workflow; GET reads its status.
import { defineHandler } from "void";
import { z } from "zod";
import { Market } from "@schema";
import Campaigns from "../../../workflows/campaigns";

export const POST = defineHandler.withValidator({
  query: z.object({
    dryRun: z.stringbool().default(false),
    markets: z
      .string()
      .transform((value) => value.split(","))
      .pipe(z.array(Market))
      .optional(),
  }),
})(async (_c, { query }) => {
  const instance = await Campaigns.create({ params: query });
  return { id: instance.id };
});

export const GET = defineHandler.withValidator({
  query: z.object({ id: z.string() }),
})(async (_c, { query }) => {
  const instance = await Campaigns.get(query.id);
  return instance.status();
});

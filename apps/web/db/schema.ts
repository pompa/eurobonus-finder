import { createSelectSchema } from "void/drizzle-zod";
import { integer, primaryKey, sqliteTable, text } from "void/schema-d1";
import { z } from "zod";

/** The four EuroBonus country programmes. Defined once; reused by the table, the API and the workflow. */
export const Market = z.enum(["se", "no", "dk", "fi"]);
export type Market = z.infer<typeof Market>;

/** An address that leads to a Campaign: a host and, when SAS lists one, a Path. */
export const Domain = z.object({
  domain: z.string(), // host without `www.`: 'outnorth.com', 'shop.samsung.com'
  path: z.string().startsWith("/").optional(), // '/dk', '/play'
});
export type Domain = z.infer<typeof Domain>;

/** A row is a Campaign: one Partner in one Market. */
export const campaigns = sqliteTable(
  "campaigns",
  {
    partnerId: text().notNull(), // SAS shop id, the same in every Market
    // zod types `options` as an array; Drizzle needs a tuple to keep the union type.
    market: text({ enum: Market.options as [Market, ...Market[]] }).notNull(),
    name: text().notNull(),
    url: text().notNull(), // the Partner's page on SAS Online Shopping
    logoUrl: text(),
    kind: text({ enum: ["variable", "fixed"] }).notNull(),
    basePoints: integer().notNull(),
    bonusPoints: integer(), // points while a Bonus runs; replaces basePoints, is not added to it
    bonusEndsOn: text(), // 'YYYY-MM-DD', the Bonus's last day
    domains: text({ mode: "json" }).$type<Domain[]>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.partnerId, t.market] })],
);

export const campaignSchema = createSelectSchema(campaigns, {
  domains: z.array(Domain),
  bonusEndsOn: z.iso.date().nullable(),
});
export type Campaign = z.infer<typeof campaignSchema>;

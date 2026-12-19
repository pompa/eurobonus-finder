// Fetches and normalizes every market into ./out/ without touching R2.
// The deployed Workflow (src/index.ts) runs the same code and uploads the result.
import { mkdir, writeFile } from "node:fs/promises";
import { MARKETS, buildFeed, contentHash, toV1, type Market } from "../src/normalize.ts";
import { fetchAllSources } from "../src/upstream.ts";

await mkdir("out", { recursive: true });
const feed = buildFeed(await fetchAllSources(), new Date().toISOString(), (msg) =>
  console.warn(msg),
);
await writeFile("out/v2.json", JSON.stringify(feed));
console.log("v2", Object.keys(feed.partners).length, "partners", await contentHash(feed));
for (const market of Object.keys(MARKETS) as Market[]) {
  const v1 = toV1(feed, market);
  await writeFile(`out/${market}.json`, JSON.stringify(v1));
  console.log(market, Object.keys(v1.data).length, "entries", await contentHash(v1));
}

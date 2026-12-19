import { expect, test } from "vite-plus/test";
import { normalize, type UpstreamShop } from "../src/normalize.ts";
import { refreshRedirects, seedCache, targetsOf, type Fetcher } from "../src/redirects.ts";

const shop = (uuid: string): UpstreamShop => ({
  uuid,
  name: uuid,
  slug: uuid,
  commission_type: "variable",
  points: 25,
  points_campaign: 0,
  has_campaign: 0,
  campaign_ends_date: null,
});

/** A web where each URL either redirects (string) or answers 200; unknown hosts fail. */
const web = (routes: Record<string, string | 200>) => {
  const requested: string[] = [];
  const fetcher: Fetcher = async (url) => {
    requested.push(url);
    const route = routes[url];
    if (route === undefined) throw new Error("ENOTFOUND");
    return route === 200
      ? new Response("ok")
      : new Response(null, { status: 301, headers: { location: route } });
  };
  return { fetcher, requested };
};

const NOW = "2026-12-19T03:00:00.000Z";

test("a domain that redirects to another host with a path gets a key for that host", async () => {
  const list = { "www.outnorth.se": "outnorth", "cdon.se": "cdon" };
  const { fetcher } = web({
    "https://www.outnorth.se": "https://www.outnorth.com/se/",
    "https://www.outnorth.com/se/": 200,
    "https://cdon.se": "/start",
    "https://cdon.se/start": 200,
  });
  const cache = await refreshRedirects({}, Object.keys(list), NOW, 10, fetcher);
  expect(cache).toEqual({
    "www.outnorth.se": { target: "outnorth.com", checkedAt: NOW },
    "cdon.se": { target: null, checkedAt: NOW },
  });

  const { data } = normalize(
    "se",
    list,
    [shop("outnorth"), shop("cdon")],
    NOW,
    () => {},
    targetsOf(cache),
  );
  expect(Object.keys(data)).toEqual(["cdon.se", "outnorth.com", "outnorth.se"]);
  expect(data["outnorth.com"]?.id).toBe("outnorth");
});

test("a listed path is followed, not just its host", async () => {
  const { fetcher } = web({
    "https://www.underarmour.eu/en-se": "https://www.underarmour.se/sv-se/",
    "https://www.underarmour.se/sv-se/": 200,
  });
  const cache = await refreshRedirects({}, ["www.underarmour.eu/en-se"], NOW, 10, fetcher);
  expect(targetsOf(cache)).toEqual({ "www.underarmour.eu/en-se": "underarmour.se" });
});

test("redirect targets never take over a host another shop is listed on", () => {
  const logged: object[] = [];
  const { data } = normalize(
    "fi",
    { "discshop.fi": "discshop", "cdon.fi": "cdon", "a.fi": "a", "b.fi": "b" },
    [shop("discshop"), shop("cdon"), shop("a"), shop("b")],
    NOW,
    (m) => logged.push(m),
    // discshop lands on a listed partner (also via a subdomain); a and b land on the same host.
    { "discshop.fi": "shop.cdon.fi", "a.fi": "parked.example", "b.fi": "parked.example" },
  );
  expect(Object.keys(data)).toEqual(["a.fi", "b.fi", "cdon.fi", "discshop.fi"]);
  expect(data["cdon.fi"]?.id).toBe("cdon");
  expect(logged).toEqual([
    { event: "ambiguous_redirect", target: "parked.example", uuids: ["a", "b"] },
  ]);
});

test("each run spends its budget on the least recently checked entries", async () => {
  const { fetcher, requested } = web({
    "https://new.se": 200,
    "https://old.se": "https://old.com/",
    "https://old.com/": 200,
    "https://fresh.se": 200,
  });
  const cache = await refreshRedirects(
    {
      "old.se": { target: null, checkedAt: "2026-11-01T03:00:00.000Z" },
      "fresh.se": { target: "fresh.com", checkedAt: "2026-12-18T03:00:00.000Z" },
      "gone.se": { target: "gone.com", checkedAt: "2026-12-18T03:00:00.000Z" },
    },
    ["fresh.se", "old.se", "new.se"],
    NOW,
    3,
    fetcher,
  );
  expect(requested.sort()).toEqual(["https://new.se", "https://old.com/", "https://old.se"]);
  expect(cache).toEqual({
    "new.se": { target: null, checkedAt: NOW },
    "old.se": { target: "old.com", checkedAt: NOW },
    // Out of budget: untouched until a later run. gone.se is no longer listed.
    "fresh.se": { target: "fresh.com", checkedAt: "2026-12-18T03:00:00.000Z" },
  });
});

test("a failing entry keeps its last known target and goes to the back of the line", async () => {
  const { fetcher } = web({});
  const cache = await refreshRedirects(
    seedCache({ "www.outnorth.se": "outnorth.com" }),
    ["www.outnorth.se"],
    NOW,
    10,
    fetcher,
  );
  expect(cache).toEqual({ "www.outnorth.se": { target: "outnorth.com", checkedAt: NOW } });
});

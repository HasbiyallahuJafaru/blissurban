/**
 * Checks /api/notify against a local production build: `npm run build` first,
 * then `node scripts/check-orders.mjs`. Telegram is stubbed and the token is
 * fake, so nothing can reach the staff group. Menu ids are read from Sanity.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const PORT = 3111;

const stub = `const real = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (!String(url?.url ?? url).startsWith("https://api.telegram.org/")) return real(url, init);
  const { text } = JSON.parse(init.body);
  if (text.includes("FAILLAUNDRY") && text.includes("LAUNDRY</b>")) return new Response("stub", { status: 500 });
  console.log("STUB_SENT " + JSON.stringify(text));
  return new Response('{"ok":true}');
};`;

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
  env: {
    ...process.env,
    NODE_OPTIONS: `--import data:text/javascript,${encodeURIComponent(stub)}`,
    TELEGRAM_BOT_TOKEN: "fake-token-for-checks",
    TELEGRAM_CHAT_ID: "0",
    NOTIFY_LIMIT_PER_IP: "1000",
    NOTIFY_LIMIT_GLOBAL: "1000",
  },
});
const sent = [];
let log = "";
server.stdout.on("data", (d) => {
  log += d;
  for (const m of String(d).matchAll(/^STUB_SENT (.*)$/gm)) sent.push(JSON.parse(m[1]));
});
server.stderr.on("data", (d) => (log += d));

try {
  for (let i = 0; ; i++) {
    if (await fetch(`http://localhost:${PORT}/privacy`).then((r) => r.ok, () => false)) break;
    assert.ok(i < 60, `server did not start:\n${log}`);
    await new Promise((r) => setTimeout(r, 500));
  }

  const { NEXT_PUBLIC_SANITY_PROJECT_ID: id, NEXT_PUBLIC_SANITY_DATASET: ds = "production" } = process.env;
  const query = `{
    "room": *[_type=="room" && available==true && kind!="hall"][0]{_id},
    "hall": *[_type=="room" && available==true && kind=="hall"][0]{_id},
    "dish": *[_type=="restaurantItem" && available==true && onRequest!=true][0]{_id, price},
    "wash": *[_type=="laundryItem" && available==true && onRequest!=true][0]{_id, price},
    "route": *[_type=="transportItem" && available==true][0]{_id}
  }`;
  const { result: item } = await (
    await fetch(`https://${id}.api.sanity.io/v2025-01-01/data/query/${ds}?query=${encodeURIComponent(query)}`)
  ).json();

  const day = (n) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(Date.now() + n * 86_400_000);
  const who = { name: "Check Script", phone: "0801 234 5678", elapsed: 9000 };
  const room = { type: "reservation", roomId: item.room._id, checkIn: day(1), checkOut: day(2), guests: 1, ...who };
  const dish = { id: item.dish._id, qty: 1, price: item.dish.price };
  const wash = { id: item.wash._id, qty: 1, price: item.wash.price };
  const order = { type: "order", lines: [dish], fulfilment: "room", place: "1", ...who };
  const ride = { type: "transfer", routeId: item.route._id, date: day(1), time: "14:30", trip: "oneWay", pickup: "Hotel", passengers: 1, ...who };

  /** Posts one body and says how many desk messages it produced. */
  async function post(body) {
    const before = sent.length;
    const res = await fetch(`http://localhost:${PORT}/api/notify`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    await new Promise((r) => setTimeout(r, 100));
    return { status: res.status, json, sent: sent.slice(before) };
  }

  const refused = [
    ["a phone of letters", { ...room, phone: "abcdefghij" }],
    ["a past date", { ...room, checkIn: day(-1) }],
    ["a date that does not exist", { ...room, checkOut: "2030-02-30" }],
    ["check out on check in", { ...room, checkOut: day(1) }],
    ["a dish booked as a room", { ...room, roomId: item.dish._id }],
    ["a driver with nowhere to go", { ...room, transfer: "arrival" }],
    ["a past car date", { ...ride, date: day(-1) }],
    ["a car time that is not a time", { ...ride, time: "soon" }],
    ["a very fast send", { ...order, elapsed: 500 }],
  ];
  for (const [what, body] of refused) {
    const r = await post(body);
    assert.equal(r.status, 400, what);
    assert.equal(r.sent.length, 0, what);
  }

  let r = await post({ ...order, hp: "a bot" });
  assert.equal(r.sent.length, 0, "honeypot");

  r = await post({ ...room, note: "arriving late" });
  assert.equal(r.status, 200);
  assert.match(r.sent[0], /arriving late/);
  assert.match(r.sent[0], /Nights:<\/b> 1/);

  r = await post({ ...room, roomId: item.hall._id, checkOut: day(1) });
  assert.match(r.sent[0], /Days:<\/b> 1/, "one hall date is one day");

  assert.equal((await post(ride)).sent.length, 1);

  r = await post({ ...order, lines: [dish, { id: "gone", qty: 1, price: 1 }] });
  assert.equal(r.status, 409);
  assert.deepEqual(r.json.unavailable, ["gone"]);
  assert.equal(r.sent.length, 0, "nothing is dropped quietly");

  r = await post({ ...order, lines: [{ ...dish, price: dish.price - 1 }] });
  assert.equal(r.status, 409);
  assert.equal(r.json.prices[dish.id], item.dish.price);

  r = await post({ ...order, name: "FAILLAUNDRY", lines: [dish, wash] });
  assert.equal(r.status, 502);
  assert.deepEqual(r.json.delivered, [dish.id], "a part-sent order says which part arrived");

  r = await post({ ...order, lines: [dish, wash] });
  assert.equal(r.status, 200);
  assert.equal(r.sent.length, 2);

  console.log("ALL ORDER CHECKS PASSED");
} finally {
  server.kill();
}

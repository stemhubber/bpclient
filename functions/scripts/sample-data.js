// Sample data for the emulators: two made-up shops, all four staff roles and
// orders in every step (handover task 1.4). Every ID, time and code is fixed,
// so a reset always gives the same data. Every name, number, email and
// address is invented: emails use the reserved .example domain and phone
// numbers start +2700, which no real number does.
//
// Orders are built with the shared rules in the function bundle, so they are
// the same shape the server will write.
const { createHash } = require("node:crypto");
const { domain } = require("../lib/index.js");

const DAY_MS = 24 * 60 * 60 * 1000;
const at = (text) => Date.parse(`${text}:00+02:00`);
// Kept 29 days, so the 30-day promise holds (section 4).
const thirtyDays = (ms) => ({ __time: ms + 29 * DAY_MS });
// Five calendar years, leap days included. Johannesburg has no clock
// changes, so adding years to the UTC date keeps the local time.
const fiveYears = (ms) => {
  const date = new Date(ms);
  date.setUTCFullYear(date.getUTCFullYear() + 5);
  return { __time: date.getTime() };
};

// Fixed stand-ins for the random values the server will make: a 128-bit
// tracking ID and a 4-digit handover code.
const fixedHex = (seed, length) => createHash("sha256").update(seed).digest("hex").slice(0, length);
const fixedDigits = (seed) => String(parseInt(fixedHex(seed, 8), 16) % 10000).padStart(4, "0");

const ROLES = ["owner", "manager", "kitchen", "driver"];

const shops = {
  "sample-grill": {
    name: "Sample Grill",
    address: "1 Example Street, Sampleton",
    phone: "+27000000101",
    takingOrders: true,
    opened: true,
    hours: {
      mon: [{ open: "10:00", close: "22:00" }],
      tue: [{ open: "10:00", close: "22:00" }],
      wed: [{ open: "10:00", close: "22:00" }],
      thu: [{ open: "10:00", close: "22:00" }],
      fri: [{ open: "10:00", close: "02:00" }],
      sat: [{ open: "10:00", close: "02:00" }],
      sun: [{ open: "12:00", close: "20:00" }],
    },
    areas: [
      { id: "centre", name: "Town centre", feeCents: 1500, lastTime: "21:30", paused: false },
      { id: "hill", name: "The hill", feeCents: 2500, lastTime: "21:00", paused: false },
      { id: "farms", name: "Farms", feeCents: 4000, lastTime: "19:00", paused: true },
    ],
  },
  "sample-bakery": {
    name: "Sample Bakery",
    address: "2 Example Lane, Sampleton",
    phone: "+27000000102",
    takingOrders: true,
    opened: true,
    hours: {
      mon: [{ open: "07:00", close: "15:00" }],
      tue: [{ open: "07:00", close: "15:00" }],
      wed: [{ open: "07:00", close: "15:00" }],
      thu: [{ open: "07:00", close: "15:00" }],
      fri: [{ open: "07:00", close: "15:00" }],
      sat: [{ open: "07:00", close: "12:00" }],
      sun: [],
    },
    areas: [],
  },
};

const menus = {
  "sample-grill": {
    version: 1,
    sections: [
      {
        id: "mains",
        name: "Mains",
        items: [
          { id: "kota", name: "Kota", description: "Quarter loaf with chips and polony", priceCents: 3500, sizes: [], allergens: ["gluten"], soldOut: false },
          {
            id: "wings",
            name: "Chicken wings",
            description: "Grilled, with sauce",
            sizes: [
              { id: "six", name: "6 pieces", priceCents: 6000 },
              { id: "twelve", name: "12 pieces", priceCents: 11000 },
            ],
            allergens: [],
            soldOut: false,
          },
          { id: "ribs", name: "Pork ribs", description: "Half rack", priceCents: 9500, sizes: [], allergens: [], soldOut: true },
        ],
      },
      {
        id: "sides",
        name: "Sides",
        items: [
          { id: "chips", name: "Chips", description: "", priceCents: 2500, sizes: [], allergens: [], soldOut: false },
          { id: "pap", name: "Pap", description: "", priceCents: 1500, sizes: [], allergens: [], soldOut: false },
          { id: "cola", name: "Cola 440 ml", description: "", priceCents: 1800, sizes: [], allergens: [], soldOut: false },
        ],
      },
    ],
  },
  "sample-bakery": {
    version: 1,
    sections: [
      {
        id: "bread",
        name: "Bread",
        items: [
          { id: "white", name: "White loaf", description: "", priceCents: 2200, sizes: [], allergens: ["gluten"], soldOut: false },
          { id: "vetkoek", name: "Vetkoek", description: "With mince", priceCents: 2000, sizes: [], allergens: ["gluten", "egg"], soldOut: false },
        ],
      },
      {
        id: "cakes",
        name: "Cakes",
        items: [
          {
            id: "carrot",
            name: "Carrot cake",
            description: "",
            sizes: [
              { id: "slice", name: "Slice", priceCents: 3500 },
              { id: "whole", name: "Whole cake", priceCents: 28000 },
            ],
            allergens: ["gluten", "egg", "nuts", "milk"],
            soldOut: false,
          },
        ],
      },
    ],
  },
};

function staff(shopId) {
  const short = shopId.replace("sample-", "");
  const people = ROLES.map((role) => ({
    uid: `${short}-${role}`,
    email: `${role}@${shopId}.example`,
    displayName: `${role[0].toUpperCase()}${role.slice(1)} at ${shops[shopId].name}`,
    role,
    active: true,
  }));
  // A removed member, for the access tests in task 2.4.
  if (shopId === "sample-grill") {
    people.push({ uid: "grill-removed", email: "removed@sample-grill.example", displayName: "Removed from Sample Grill", role: "kitchen", active: false });
  }
  return people;
}

// Each order: the request, when it was placed, then the steps it went through.
// Steps are [to, minutesAfterPlacing, role, extra].
const orderPlans = {
  "sample-grill": [
    { key: "new", placed: "2026-12-22T12:00", request: { how: "collect", lines: [{ itemId: "kota", qty: 1 }, { itemId: "cola", qty: 1 }] }, steps: [] },
    { key: "preparing", placed: "2026-12-22T12:05", request: { how: "collect", lines: [{ itemId: "wings", sizeId: "six", qty: 1, ifOut: "swap" }] }, steps: [["preparing", 2, "kitchen"]] },
    {
      key: "ready",
      placed: "2026-12-22T11:40",
      request: { how: "collect", lines: [{ itemId: "kota", qty: 2 }, { itemId: "chips", qty: 1 }] },
      steps: [["preparing", 1, "kitchen"], ["ready", 12, "kitchen", { checked: true }]],
    },
    {
      key: "collected",
      placed: "2026-12-22T11:00",
      request: { how: "collect", lines: [{ itemId: "pap", qty: 1 }, { itemId: "wings", sizeId: "twelve", qty: 1 }] },
      steps: [["preparing", 2, "kitchen"], ["ready", 15, "kitchen"], ["collected", 25, "kitchen"]],
      pay: { method: "cash", minutes: 25 },
    },
    {
      key: "on_the_way",
      placed: "2026-12-22T11:30",
      request: { how: "delivery", areaId: "centre", lines: [{ itemId: "kota", qty: 1 }] },
      steps: [["preparing", 1, "kitchen"], ["ready", 10, "kitchen"], ["on_the_way", 14, "driver"]],
    },
    {
      key: "delivered",
      placed: "2026-12-22T10:30",
      request: { how: "delivery", areaId: "hill", lines: [{ itemId: "wings", sizeId: "six", qty: 2 }] },
      steps: [["preparing", 1, "kitchen"], ["ready", 12, "kitchen"], ["on_the_way", 15, "driver"], ["delivered", 35, "driver"]],
      pay: { method: "card", minutes: 35 },
    },
    {
      key: "cancelled",
      placed: "2026-12-22T10:45",
      request: { how: "collect", lines: [{ itemId: "chips", qty: 2 }] },
      steps: [["cancelled", 3, "manager", { reason: "Customer phoned to cancel" }]],
    },
    {
      key: "changed",
      placed: "2026-12-22T12:10",
      request: { how: "collect", lines: [{ itemId: "kota", qty: 2, ifOut: "leave_out" }, { itemId: "wings", sizeId: "twelve", qty: 1, ifOut: "swap" }] },
      steps: [["preparing", 1, "kitchen"]],
      pay: { method: "transfer", minutes: 0 },
      changes: [
        [{ lineIndex: 0, action: "leave_out", qty: 1 }, 4, "kitchen"],
        [{ lineIndex: 1, action: "swap", qty: 1, swapItemId: "wings", swapSizeId: "six" }, 5, "kitchen"],
      ],
    },
    {
      key: "cannot_deliver",
      placed: "2026-12-22T11:15",
      request: { how: "delivery", areaId: "hill", lines: [{ itemId: "chips", qty: 1 }, { itemId: "cola", qty: 1 }] },
      steps: [["preparing", 1, "kitchen"], ["ready", 8, "kitchen"], ["on_the_way", 10, "driver"]],
      cannotDeliver: { minutes: 30, reason: "Nobody answered at the gate" },
    },
  ],
  "sample-bakery": [
    { key: "new", placed: "2026-12-22T09:00", request: { how: "collect", lines: [{ itemId: "white", qty: 2 }] }, steps: [] },
    { key: "preparing", placed: "2026-12-22T08:50", request: { how: "collect", lines: [{ itemId: "vetkoek", qty: 3 }] }, steps: [["preparing", 1, "kitchen"]] },
    { key: "ready", placed: "2026-12-22T08:30", request: { how: "collect", lines: [{ itemId: "carrot", sizeId: "slice", qty: 2 }] }, steps: [["preparing", 1, "kitchen"], ["ready", 5, "kitchen"]] },
    {
      key: "collected",
      placed: "2026-12-22T08:00",
      request: { how: "collect", lines: [{ itemId: "carrot", sizeId: "whole", qty: 1 }] },
      steps: [["preparing", 1, "kitchen"], ["ready", 10, "kitchen"], ["collected", 20, "kitchen"]],
      pay: { method: "cash", minutes: 20 },
    },
    { key: "cancelled", placed: "2026-12-22T08:15", request: { how: "collect", lines: [{ itemId: "white", qty: 1 }] }, steps: [["cancelled", 30, "owner", { reason: "Not collected" }]] },
  ],
};

function buildOrder(shopId, plan, index) {
  const short = shopId.replace("sample-", "");
  const orderId = `sample-${short}-${String(index + 1).padStart(2, "0")}`;
  const placedAt = at(plan.placed);
  const lines = domain.priceLines(menus[shopId], plan.request.lines);
  const food = lines.reduce((sum, line) => sum + line.lineCents, 0);
  const fee = plan.request.how === "delivery" ? shops[shopId].areas.find((a) => a.id === plan.request.areaId).feeCents : 0;
  const quote = domain.quoteOrder({
    shop: shops[shopId],
    menu: menus[shopId],
    request: { ...plan.request, seenTotalCents: food + fee },
    nowMs: placedAt,
  });
  let order = domain.createOrder({ shopId, number: index + 1, quote, nowMs: placedAt, linkCode: `${short}-counter` });
  const uid = (role) => `${short}-${role}`;
  const minutes = (n) => placedAt + n * 60 * 1000;

  // Stand-in for the payment request of task 2.2: record it, and count it as
  // a change to the order.
  const pay = (when) => ({
    ...order,
    version: order.version + 1,
    payment: { status: "paid", method: plan.pay.method, by: uid("kitchen"), at: when },
  });
  if (plan.pay && plan.pay.minutes === 0) order = pay(placedAt);
  plan.steps.forEach(([to, n, role, extra = {}]) => {
    order = domain.move(order, { to, seen: order.status, by: uid(role), at: minutes(n), ...extra });
  });
  (plan.changes || []).forEach(([change, n, role]) => {
    order = domain.applyChange(order, change, { menu: menus[shopId], by: uid(role), at: minutes(n) });
  });
  if (plan.cannotDeliver) {
    order = domain.cannotDeliver(order, { seen: order.status, by: uid("driver"), at: minutes(plan.cannotDeliver.minutes), reason: plan.cannotDeliver.reason });
  }
  if (plan.pay && plan.pay.minutes > 0) order = pay(minutes(plan.pay.minutes));

  const trackId = fixedHex(`sample-track-${orderId}`, 32);
  const handoverCode = order.how === "delivery" ? fixedDigits(`sample-code-${orderId}`) : null;
  const n = index + 1;
  const docs = [
    { path: `orders/${orderId}`, data: { ...order, expiresAt: fiveYears(placedAt) } },
    {
      path: `contacts/${orderId}`,
      data: { shopId, name: `Sample Customer ${short} ${n}`, phone: `+2700000${short === "grill" ? 2 : 3}${String(n).padStart(3, "0")}`, note: n === 1 ? "No onions, please" : "", expiresAt: thirtyDays(placedAt) },
    },
    { path: `orderKeys/${orderId}`, data: { trackId, handoverCode, expiresAt: thirtyDays(placedAt) } },
    {
      path: `tracking/${trackId}`,
      data: {
        shopId,
        shopName: shops[shopId].name,
        number: order.number,
        status: order.status,
        how: order.how,
        lines: order.lines.map(({ name, size, qty, unitCents, lineCents }) => ({ name, size, qty, unitCents, lineCents })),
        changes: order.changes.map(({ lineIndex, action, qty, swapTo }) => ({ lineIndex, action, qty, swapTo: swapTo ? { name: swapTo.name, size: swapTo.size } : null })),
        dueCents: order.dueCents,
        totalCents: order.totalCents,
        steps: order.history.map(({ status, at: when }) => ({ status, at: when })),
        // Shown only while the order is on the way (section 7a).
        handoverCode: order.status === "on_the_way" ? handoverCode : null,
        expiresAt: thirtyDays(placedAt),
      },
    },
  ];
  if (order.how === "delivery") {
    docs.push({
      path: `deliveries/${orderId}`,
      data: { shopId, address: `${10 + n} Example Road, Sampleton`, directions: "Blue gate", driverUid: uid("driver"), expiresAt: thirtyDays(placedAt) },
    });
  }
  return { order, docs };
}

function buildSampleData() {
  const users = [];
  const docs = [];
  Object.keys(shops).forEach((shopId) => {
    const short = shopId.replace("sample-", "");
    const { areas, ...shop } = shops[shopId];
    docs.push({ path: `shops/${shopId}`, data: { ...shop, areas } });
    docs.push({ path: `shops/${shopId}/public/menu`, data: menus[shopId] });
    docs.push({ path: `shops/${shopId}/private/settings`, data: { plan: "pilot", pausedAreas: { farms: "Driver on leave" }, alerts: { lateMinutes: 5 } } });
    docs.push({ path: `links/${short}-counter`, data: { shopId, place: "Counter" } });
    staff(shopId).forEach((person) => {
      users.push({ uid: person.uid, email: person.email, displayName: person.displayName, emailVerified: true });
      docs.push({ path: `shops/${shopId}/members/${person.uid}`, data: { role: person.role, name: person.displayName, active: person.active } });
    });
    // Numbered in the order they were placed, as the day counter would.
    const plans = [...orderPlans[shopId]].sort((a, b) => (a.placed < b.placed ? -1 : 1));
    plans.forEach((plan, index) => docs.push(...buildOrder(shopId, plan, index).docs));
    docs.push({ path: `shops/${shopId}/counters/2026-12-22`, data: { last: plans.length, expiresAt: { __time: at("2026-12-29T00:00") } } });
  });
  // Grill owner also helps at the bakery, to test one person in two shops.
  docs.push({ path: "shops/sample-bakery/members/grill-owner", data: { role: "kitchen", name: "Owner at Sample Grill", active: true } });
  return { users, docs };
}

module.exports = { buildSampleData, ROLES };

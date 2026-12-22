const test = require("node:test");
const assert = require("node:assert/strict");
const { buildSampleData, ROLES } = require("../scripts/sample-data.js");

const { users, docs } = buildSampleData();
const byPath = (prefix) => docs.filter((d) => d.path.startsWith(prefix));
const orders = byPath("orders/").map((d) => d.data);

test("the same data every time", () => {
  assert.deepEqual(buildSampleData(), buildSampleData());
});

test("orders in every step, for collect and delivery", () => {
  const grill = new Set(orders.filter((o) => o.shopId === "sample-grill").map((o) => o.status));
  assert.deepEqual([...grill].sort(), ["cancelled", "collected", "delivered", "new", "on_the_way", "preparing", "ready"]);
  const bakery = new Set(orders.filter((o) => o.shopId === "sample-bakery").map((o) => o.status));
  assert.deepEqual([...bakery].sort(), ["cancelled", "collected", "new", "preparing", "ready"]);
  assert.ok(orders.some((o) => o.changes.length > 0 && o.dueCents < o.totalCents), "a changed order");
  assert.ok(orders.some((o) => o.cannotDeliver === true), "a cannot-deliver order");
  assert.ok(orders.some((o) => o.payment.status === "paid"), "a paid order");
  assert.ok(orders.some((o) => o.refund && o.refund.owedCents > 0), "a paid order with money owed back");
});

test("all four staff roles in both shops, and a removed member", () => {
  for (const shop of ["sample-grill", "sample-bakery"]) {
    const roles = byPath(`shops/${shop}/members/`).filter((d) => d.data.active).map((d) => d.data.role);
    for (const role of ROLES) assert.ok(roles.includes(role), `${shop} has a ${role}`);
  }
  assert.ok(byPath("shops/sample-grill/members/").some((d) => d.data.active === false));
  const memberUids = new Set(byPath("shops/").filter((d) => d.path.includes("/members/")).map((d) => d.path.split("/").pop()));
  for (const uid of memberUids) assert.ok(users.some((u) => u.uid === uid), `${uid} has an account`);
});

test("orders and tracking records hold no customer details or tracking link", () => {
  const forbidden = /"(name|phone|address|directions|note|trackId|handoverCode)":/;
  for (const order of orders) {
    // Item and area names are menu and shop data, not customer details.
    const withoutLines = { ...order, lines: [], changes: [], area: null };
    assert.doesNotMatch(JSON.stringify(withoutLines), forbidden, `order ${order.shopId} ${order.number}`);
  }
  for (const { path, data } of byPath("tracking/")) {
    const { handoverCode, lines, changes, shopName, ...rest } = data;
    assert.doesNotMatch(JSON.stringify(rest), forbidden, path);
    if (data.status !== "on_the_way") assert.equal(handoverCode, null, `${path} shows a code only while on the way`);
  }
});

test("only made-up contact details", () => {
  const phones = docs.filter((d) => "phone" in d.data).map((d) => d.data.phone);
  assert.ok(phones.length > 10, "phone numbers are checked");
  for (const phone of phones) assert.match(phone, /^\+2700\d{7}$/, phone);
  const emails = users.map((u) => u.email);
  assert.ok(emails.length > 0, "emails are checked");
  for (const email of emails) assert.match(email, /^[\w.+-]+@[\w.-]+\.example$/, email);
  for (const match of JSON.stringify(docs).match(/[\w.+-]+@[\w.-]+/g) || []) assert.match(match, /\.example$/, match);
});

test("order numbers follow the time each order was placed", () => {
  for (const shop of ["sample-grill", "sample-bakery"]) {
    const mine = orders.filter((o) => o.shopId === shop).sort((a, b) => a.number - b.number);
    mine.forEach((o, i) => {
      assert.equal(o.number, i + 1);
      if (i > 0) assert.ok(o.placedAt > mine[i - 1].placedAt, `${shop} #${o.number}`);
    });
  }
});

test("every order is kept five calendar years", () => {
  assert.ok(orders.length > 0);
  for (const order of orders) {
    const placed = new Date(order.placedAt);
    placed.setUTCFullYear(placed.getUTCFullYear() + 5);
    assert.equal(order.expiresAt.__time, placed.getTime(), `order ${order.number}`);
  }
});

test("details kept 30 days expire within 29 days of the order", () => {
  for (const { path, data } of [...byPath("contacts/"), ...byPath("deliveries/"), ...byPath("tracking/"), ...byPath("orderKeys/")]) {
    assert.ok(data.expiresAt && data.expiresAt.__time, `${path} has a removal date`);
  }
  for (const { path, data } of byPath("contacts/")) {
    const id = path.split("/")[1];
    const order = docs.find((d) => d.path === `orders/${id}`).data;
    assert.equal(data.expiresAt.__time - order.placedAt, 29 * 24 * 60 * 60 * 1000);
  }
});

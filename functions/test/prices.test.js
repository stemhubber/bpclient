// The same price cases as src/domain/prices.test.js, run against lib/index.js:
// the bundle the functions deploy and run. If phone and server ever price an
// order differently, one of the two tests fails.
const test = require("node:test");
const assert = require("node:assert/strict");
const { cases, quotes, shop, menu } = require("../../src/domain/price-cases.json");
const { domain } = require("../lib/index.js");

for (const { name, cart, totalCents } of cases) {
  test(`shared price case, in the function bundle: old cart: ${name}`, () => {
    assert.equal(domain.cartTotalCents(cart), totalCents);
  });
}

for (const { name, at, request, expect: want, error } of quotes) {
  test(`shared price case, in the function bundle: quote: ${name}`, () => {
    const quote = () => domain.quoteOrder({ shop, menu, request, nowMs: Date.parse(at) });
    if (error) {
      assert.throws(quote, (e) => e.code === error);
    } else {
      const got = quote();
      assert.deepEqual({ foodCents: got.foodCents, feeCents: got.feeCents, totalCents: got.totalCents }, want);
    }
  });
}

test("the bundle carries its own copy of the rules", () => {
  const source = require("node:fs").readFileSync(require.resolve("../lib/index.js"), "utf8");
  assert.match(source, /function cartTotalCents/);
  assert.match(source, /function quoteOrder/);
});

test("the bundle counts days in Johannesburg, whatever the server's time zone", () => {
  assert.equal(domain.dayOf(Date.parse("2026-12-22T22:30:00Z")), "2026-12-23");
});

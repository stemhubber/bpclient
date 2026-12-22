// The same price cases as src/domain/prices.test.js, run against lib/index.js:
// the bundle the functions deploy and run. If phone and server ever price an
// order differently, one of the two tests fails.
const test = require("node:test");
const assert = require("node:assert/strict");
const { cases } = require("../../src/domain/price-cases.json");
const { domain } = require("../lib/index.js");

for (const { name, cart, totalCents } of cases) {
  test(`shared price case, in the function bundle: ${name}`, () => {
    assert.equal(domain.cartTotalCents(cart), totalCents);
  });
}

test("the bundle carries its own copy of the rules", () => {
  const source = require("node:fs").readFileSync(require.resolve("../lib/index.js"), "utf8");
  assert.match(source, /function cartTotalCents/);
});

import { cartTotalCents } from "./orders";
import { cases } from "./price-cases.json";

// functions/test/prices.test.js runs the same cases against the bundled
// server copy of these rules.
describe("shared price cases, in the app", () => {
  test.each(cases.map((c) => [c.name, c]))("%s", (_, { cart, totalCents }) => {
    expect(cartTotalCents(cart)).toBe(totalCents);
  });
});

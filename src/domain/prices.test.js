import { cartTotalCents } from "./orders";
import { quoteOrder } from "./menu";
import { cases, quotes, shop, menu } from "./price-cases.json";

// functions/test/prices.test.js runs the same cases against the bundled
// server copy of these rules.
describe("shared price cases, in the app", () => {
  test.each(cases.map((c) => [c.name, c]))("old cart: %s", (_, { cart, totalCents }) => {
    expect(cartTotalCents(cart)).toBe(totalCents);
  });

  test.each(quotes.map((q) => [q.name, q]))("quote: %s", (_, { at, request, expect: want, error }) => {
    const quote = () => quoteOrder({ shop, menu, request, nowMs: Date.parse(at) });
    if (error) expect(quote).toThrow(expect.objectContaining({ code: error }));
    else expect(quote()).toMatchObject(want);
  });
});

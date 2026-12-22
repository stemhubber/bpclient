import { cartTotalCents } from "./orders";
import { quoteOrder } from "./menu";
import { cases, quotes, shop, menu } from "./price-cases.json";

// functions/test/prices.test.js runs the same cases against the bundled
// server copy of these rules.
describe("shared price cases, in the app", () => {
  test.each(cases.map((c) => [c.name, c]))("old cart: %s", (_, { cart, totalCents }) => {
    expect(cartTotalCents(cart)).toBe(totalCents);
  });

  const quote = ({ at, request }) => quoteOrder({ shop, menu, request, nowMs: Date.parse(at) });

  test.each(quotes.filter((q) => !q.error).map((q) => [q.name, q]))("quote: %s", (_, q) => {
    expect(quote(q)).toMatchObject(q.expect);
  });

  test.each(quotes.filter((q) => q.error).map((q) => [q.name, q]))("quote refused: %s", (_, q) => {
    expect(() => quote(q)).toThrow(expect.objectContaining({ code: q.error }));
  });
});

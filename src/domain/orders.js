// Pure order rules shared by checkout, the kitchen view and receipts.
// No Firebase imports here: this module is meant to move into Cloud Functions
// unchanged once order creation becomes server-side (docs/10-delivery/engineering-plan.md, BP-130).

export const ORDER_SCHEMA_VERSION = 2;
export const CURRENCY = "ZAR";

export const ORDER_STATUSES = ["Pending", "Preparing", "Ready", "Completed", "Cancelled"];
const FLOW = ["Pending", "Preparing", "Ready", "Completed"];
const TERMINAL = new Set(["Completed", "Cancelled"]);

export const PAYMENT_METHODS = new Set(["instore", "cod"]);

export function toCents(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return Math.round(amount * 100);
}

export function formatRand(cents) {
  const value = Number(cents) || 0;
  return value % 100 === 0 ? `R${value / 100}` : `R${(value / 100).toFixed(2)}`;
}

function lineKey(product) {
  return `${product?.id ?? ""}|${product?.name ?? ""}|${toCents(product?.price)}`;
}

// The cart holds one entry per tap, so the same product can appear several times.
// Collapse duplicates into quantity lines with a price snapshot in cents.
export function groupCartLines(cart) {
  if (!Array.isArray(cart)) return [];
  const lines = new Map();
  cart.forEach((entry) => {
    const product = typeof entry?.toJSON === "function" ? entry.toJSON() : entry;
    if (!product?.name) return;
    const key = lineKey(product);
    const existing = lines.get(key);
    if (existing) {
      existing.quantity += 1;
      existing.lineTotalCents += existing.unitPriceCents;
      return;
    }
    const unitPriceCents = toCents(product.price);
    lines.set(key, {
      productId: product.id != null ? String(product.id) : null,
      name: String(product.name).slice(0, 160),
      description: String(product.description || "").slice(0, 500),
      waitingTime: product.waitingTime || null,
      image: product.image || "",
      unitPriceCents,
      quantity: 1,
      lineTotalCents: unitPriceCents,
    });
  });
  return [...lines.values()];
}

export function cartTotalCents(cart) {
  return groupCartLines(cart).reduce((sum, line) => sum + line.lineTotalCents, 0);
}

export function normalizeStoreId(storeId) {
  if (storeId === null || storeId === undefined || storeId === "") return null;
  return String(storeId);
}

// Legacy order docs stored storeId as either a number or a string, so scoped
// queries must match both forms.
export function storeIdVariants(storeId) {
  const id = normalizeStoreId(storeId);
  if (!id) return [];
  const asNumber = Number(id);
  return Number.isInteger(asNumber) && String(asNumber) === id ? [id, asNumber] : [id];
}

export const CHECKOUT_FAILED = "Failed to confirm and pay. Please try again.";

// An error written for the customer. Every other error (Firestore, network)
// stays in the console, and the customer sees CHECKOUT_FAILED instead.
function forCustomer(message) {
  return Object.assign(new Error(message), { forCustomer: true });
}

export function customerMessage(error) {
  return error?.forCustomer ? error.message : CHECKOUT_FAILED;
}

// What the checkout sends. The store always comes from the address
// (/checkout/:id), never from whichever store another screen opened last.
export function checkoutPayload({ routeStoreId, orderKey, paymentMethod, note, user }) {
  return { orderKey, paymentMethod, note, user: { uid: user?.uid, name: user?.name }, storeId: routeStoreId };
}

// Order ids keep the legacy `<epochMs>-<number>` shape because the kitchen and
// tracker views sort by the timestamp prefix and read the number aloud.
export function buildOrder({ cart, user, storeId, paymentMethod, note, orderNumber, nowMs }) {
  const items = groupCartLines(cart);
  if (items.length === 0) throw forCustomer("Your cart is empty.");
  const store = normalizeStoreId(storeId);
  if (!store) throw forCustomer("This store could not be identified. Reopen the menu and try again.");
  if (!user?.uid) throw forCustomer("Log in or register before placing your order.");

  const totalCents = items.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const number = Math.max(1, Math.floor(Number(orderNumber) || 1));

  return {
    schemaVersion: ORDER_SCHEMA_VERSION,
    id: `${nowMs}-${number}`,
    orderNumber: number,
    storeId: store,
    status: "Pending",
    statusHistory: [{ status: "Pending", atMs: nowMs }],
    items,
    itemCount: items.reduce((sum, line) => sum + line.quantity, 0),
    subtotalCents: totalCents,
    totalCents,
    currency: CURRENCY,
    payment: {
      method: PAYMENT_METHODS.has(paymentMethod) ? paymentMethod : "instore",
      status: "unpaid",
    },
    note: String(note || "").trim().slice(0, 500),
    user: { uid: String(user.uid), name: String(user.name || "").slice(0, 120) },
    createdAtMs: nowMs,
  };
}

export function allowedNextStatuses(status) {
  if (TERMINAL.has(status)) return [];
  const index = FLOW.indexOf(status);
  const forward = index === -1 ? FLOW.slice(1) : FLOW.slice(index + 1);
  return [...forward, "Cancelled"];
}

export function canTransition(from, to) {
  return allowedNextStatuses(from).includes(to);
}

// Expand a schemaVersion 2 order into the per-item rows that the existing
// views (kitchen, tracker, stats, stock, receipt) were built around. Legacy
// per-item docs pass through untouched.
export function toLegacyRows(order) {
  if (order?.schemaVersion !== ORDER_SCHEMA_VERSION) return [order];
  const rows = [];
  order.items.forEach((line) => {
    for (let i = 0; i < line.quantity; i += 1) {
      rows.push({
        ...order,
        product: {
          id: line.productId,
          name: line.name,
          description: line.description,
          waitingTime: line.waitingTime,
          image: line.image,
          price: line.unitPriceCents / 100,
        },
      });
    }
  });
  return rows;
}

export function receiptTotalCents(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return 0;
  if (Number.isInteger(rows[0]?.totalCents)) return rows[0].totalCents;
  return rows.reduce((sum, row) => sum + toCents(row?.product?.price), 0);
}

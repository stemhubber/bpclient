import { db } from "./firebase"; // your firebase config
import { collection, doc, query, where, onSnapshot, setDoc, writeBatch, arrayUnion, serverTimestamp } from "firebase/firestore";
import { formatTimestamp } from "../utils/utils";
import { buildOrder, storeIdVariants, toLegacyRows } from "../domain/orders";

const ordersCollection = collection(db, "orders");

class OrderService {
  static storeOrderCount = 0;

  // Listens only to one store's orders. Rows are returned in the legacy
  // per-item shape so existing views keep working with aggregate orders.
  static listenToStoreOrders(storeId, callback, onError) {
    const variants = storeIdVariants(storeId);
    if (variants.length === 0) return () => {};

    const storeQuery = query(ordersCollection, where("storeId", "in", variants));
    return onSnapshot(
      storeQuery,
      (snapshot) => {
        const docs = snapshot.docs.map((d) => ({ ...d.data(), firestoreId: d.id }));
        this.storeOrderCount = new Set(docs.map((o) => o.id)).size;
        callback(docs.flatMap(toLegacyRows));
      },
      (error) => {
        console.error("Failed to listen to orders:", error);
        if (onError) onError(error);
      }
    );
  }

  // A fresh document id per checkout attempt. Reusing it on retry overwrites
  // the same order instead of creating a duplicate.
  static newOrderKey() {
    return doc(ordersCollection).id;
  }

  // Writes the whole order as one document, so it either saves completely or
  // not at all. Throws on failure; callers must not treat a return as success
  // unless it resolves.
  static async createOrder(cart, { orderKey, user, storeId, paymentMethod, note }) {
    const order = buildOrder({
      cart,
      user,
      storeId,
      paymentMethod,
      note,
      orderNumber: this.storeOrderCount + 1,
      nowMs: Date.now(),
    });
    const ref = orderKey ? doc(ordersCollection, orderKey) : doc(ordersCollection);
    await setDoc(ref, { ...order, createdAt: serverTimestamp() });
    return { ...order, firestoreId: ref.id };
  }

  // Updates every document that belongs to one order: a single doc for
  // aggregate orders, one doc per item for legacy orders.
  static async updateOrderStatus(firestoreIds, newStatus) {
    const ids = [...new Set(firestoreIds)].filter(Boolean);
    if (ids.length === 0) throw new Error("Order not found.");
    const nowMs = Date.now();
    const batch = writeBatch(db);
    ids.forEach((id) => {
      batch.update(doc(db, "orders", id), {
        status: newStatus,
        lastUpdated: formatTimestamp(new Date(nowMs), true),
        statusHistory: arrayUnion({ status: newStatus, atMs: nowMs }),
      });
    });
    await batch.commit();
  }
}

export default OrderService;

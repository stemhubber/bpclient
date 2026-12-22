// Clears the local emulators and loads the sample data: `npm run reset`.
// Runs only against the emulators on this computer with a "demo-" project,
// so it cannot touch a real project. At the end it reads everything back and
// prints a fingerprint: the same fingerprint every time means the same data.
const { createHash } = require("node:crypto");

const PROJECT_ID = process.env.GCLOUD_PROJECT || "demo-bitepilot";
const FIRESTORE = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";

function refuse(message) {
  console.error(`Reset refused: ${message}`);
  process.exit(1);
}

if (!PROJECT_ID.startsWith("demo-")) refuse(`project "${PROJECT_ID}" is not a demo- project.`);
for (const host of [FIRESTORE, AUTH]) {
  if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) refuse(`${host} is not an emulator on this computer.`);
}
// Set before firebase-admin loads, so it talks to the emulators.
process.env.GCLOUD_PROJECT = PROJECT_ID;
process.env.FIRESTORE_EMULATOR_HOST = FIRESTORE;
process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH;
// Hide every place Google's libraries look for real credentials, for this
// process only: this computer has some from another tool. Firestore and
// Auth talk to the emulators without any; anything else now finds none.
delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
const nowhere = require("node:path").join(require("node:os").tmpdir(), "bitepilot-no-credentials");
process.env.APPDATA = nowhere;
process.env.HOME = nowhere;
process.env.CLOUDSDK_CONFIG = nowhere;
process.env.METADATA_SERVER_DETECTION = "none";

const { initializeApp } = require("firebase-admin/app");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const { buildSampleData } = require("./sample-data.js");

// Deletes only after checking the port really is a Firebase emulator.
async function checkEmulator(host, looksRight) {
  let text = "";
  try {
    const res = await fetch(`http://${host}/`, { signal: AbortSignal.timeout(60000) });
    text = await res.text();
  } catch (error) {
    refuse(`the emulators are not running at http://${host} (${error.cause?.code || error.message}). Start them with npm run dev.`);
  }
  if (!looksRight(text)) refuse(`http://${host} is not a Firebase emulator.`);
}

async function call(method, url) {
  let res;
  try {
    res = await fetch(url, { method, signal: AbortSignal.timeout(60000) });
  } catch (error) {
    refuse(`the emulators are not running at ${url.split("/emulator")[0]} (${error.cause?.code || error.message}). Start them with npm run dev.`);
  }
  if (!res.ok) refuse(`${method} ${url} answered ${res.status}.`);
}

// { __time: ms } in the sample data becomes a Firestore time, which the
// automatic deletion (section 4) needs.
function toFirestore(value) {
  if (Array.isArray(value)) return value.map(toFirestore);
  if (value && typeof value === "object") {
    if (Object.keys(value).length === 1 && "__time" in value) return Timestamp.fromMillis(value.__time);
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toFirestore(v)]));
  }
  return value;
}

function sorted(value) {
  if (value instanceof Timestamp) return { __time: value.toMillis() };
  if (Array.isArray(value)) return value.map(sorted);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((k) => [k, sorted(value[k])]));
  }
  return value;
}

async function readAll(ref, out) {
  const collections = await ref.listCollections();
  for (const collection of collections) {
    const docs = await collection.listDocuments();
    for (const doc of docs) {
      const snap = await doc.get();
      if (snap.exists) out.push([doc.path, sorted(snap.data())]);
      await readAll(doc, out);
    }
  }
  return out;
}

async function main() {
  await checkEmulator(FIRESTORE, (text) => text.trim() === "Ok");
  await checkEmulator(AUTH, (text) => text.includes("authEmulator"));
  await call("DELETE", `http://${FIRESTORE}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`);
  await call("DELETE", `http://${AUTH}/emulator/v1/projects/${PROJECT_ID}/accounts`);

  const app = initializeApp({ projectId: PROJECT_ID }, "sample-data");
  const db = getFirestore(app);
  const auth = getAuth(app);
  const { users, docs } = buildSampleData();

  for (const user of users) await auth.createUser(user);
  for (let i = 0; i < docs.length; i += 400) {
    const batch = db.batch();
    docs.slice(i, i + 400).forEach(({ path, data }) => batch.set(db.doc(path), toFirestore(data)));
    await batch.commit();
  }

  const stored = (await readAll(db, [])).sort(([a], [b]) => (a < b ? -1 : 1));
  const accounts = (await auth.listUsers()).users
    .map((u) => [u.uid, u.email, u.displayName, u.emailVerified])
    .sort(([a], [b]) => (a < b ? -1 : 1));
  const fingerprint = createHash("sha256").update(JSON.stringify({ stored, accounts })).digest("hex").slice(0, 16);
  console.log(`Sample data loaded into ${PROJECT_ID}: ${stored.length} documents, ${accounts.length} staff accounts. Fingerprint ${fingerprint}.`);
  await app.delete();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

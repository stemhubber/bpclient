// Rules tests, against the emulators only (pilot architecture, section 8).
// Step 1's rules refuse everything: no browser may read or write anything,
// signed in or not. Task 2.4 replaces these with the real reading rules and
// tests for each role, another shop's member, a removed member and a stranger.
//
// Run inside an emulator session: `npm run check` does this.
import test from "node:test";
import assert from "node:assert/strict";

const PROJECT = "demo-bitepilot";
const FIRESTORE = `http://${process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080"}`;
const STORAGE = `http://${process.env.FIREBASE_STORAGE_EMULATOR_HOST || "127.0.0.1:9199"}`;
const DOCS = `${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents`;

const LOCAL = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/;
if (!PROJECT.startsWith("demo-") || !LOCAL.test(FIRESTORE) || !LOCAL.test(STORAGE)) {
  throw new Error("Rules tests run only against the local emulators.");
}

// An unsigned sign-in token, which only the emulators accept.
function tokenFor(uid) {
  const now = Math.floor(Date.now() / 1000);
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return [
    part({ alg: "none", typ: "JWT" }),
    part({
      iss: `https://securetoken.google.com/${PROJECT}`,
      aud: PROJECT,
      sub: uid,
      user_id: uid,
      auth_time: now,
      iat: now,
      exp: now + 3600,
      email: `${uid}@example.test`,
      email_verified: true,
      firebase: { sign_in_provider: "password", identities: {} },
    }),
    "",
  ].join(".");
}

const PEOPLE = {
  stranger: null,
  "signed in, no shop": "nobody",
  "grill owner": "grill-owner",
  "grill manager": "grill-manager",
  "grill kitchen": "grill-kitchen",
  "grill driver": "grill-driver",
  "removed member": "grill-removed",
  "bakery owner": "bakery-owner",
};

// Every collection in section 4. Paths in EXISTING are in the sample data;
// the others have no sample document yet, and are refused all the same.
const EXISTING = [
  "shops/sample-grill",
  "shops/sample-grill/public/menu",
  "shops/sample-grill/private/settings",
  "shops/sample-grill/members/grill-owner",
  "shops/sample-grill/counters/2026-12-22",
  "orders/sample-grill-01",
  "contacts/sample-grill-01",
  "deliveries/sample-grill-05",
  "orderKeys/sample-grill-01",
  "links/grill-counter",
];
const PATHS = [
  "shops/sample-grill",
  "shops/sample-grill/public/menu",
  "shops/sample-grill/private/settings",
  "shops/sample-grill/members/grill-owner",
  "shops/sample-grill/boards/board-1",
  "shops/sample-grill/alertPhones/phone-1",
  "shops/sample-grill/days/2026-12-21",
  "shops/sample-grill/counters/2026-12-22",
  "orders/sample-grill-01",
  "contacts/sample-grill-01",
  "deliveries/sample-grill-05",
  "tracking/anything",
  "orderKeys/sample-grill-01",
  "problems/problem-1",
  "reports/report-1",
  "links/grill-counter",
  "linkDays/grill-counter_2026-12-22",
  "agreements/agreement-1",
  "dataRequests/request-1",
  "limits/limit-1",
];

async function request(method, url, uid, body) {
  const headers = { "Content-Type": "application/json" };
  if (uid) headers.Authorization = `Bearer ${tokenFor(uid)}`;
  const res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  await res.arrayBuffer();
  return res.status;
}

const collectionOf = (path) => path.split("/").slice(0, -1).join("/");
const field = { fields: { x: { stringValue: "y" } } };

for (const [who, uid] of Object.entries(PEOPLE)) {
  test(`Firestore refuses every read and write: ${who}`, async () => {
    for (const path of PATHS) {
      assert.equal(await request("GET", `${DOCS}/${path}`, uid), 403, `${who} reading ${path}`);
      assert.equal(await request("GET", `${DOCS}/${collectionOf(path)}`, uid), 403, `${who} listing ${collectionOf(path)}`);
      assert.equal(await request("PATCH", `${DOCS}/${path}`, uid, field), 403, `${who} writing ${path}`);
      assert.equal(await request("DELETE", `${DOCS}/${path}`, uid), 403, `${who} deleting ${path}`);
    }
  });

  test(`Storage refuses every read and write: ${who}`, async () => {
    const bucket = `${STORAGE}/v0/b/${PROJECT}.appspot.com/o`;
    const object = encodeURIComponent("shops/sample-grill/menu/photo.jpg");
    assert.equal(await request("GET", `${bucket}/${object}`, uid), 403, `${who} reading a photo`);
    const upload = await fetch(`${bucket}?name=${object}`, {
      method: "POST",
      headers: { "Content-Type": "image/jpeg", ...(uid ? { Authorization: `Bearer ${tokenFor(uid)}` } : {}) },
      body: Buffer.from([0xff, 0xd8, 0xff]),
    });
    await upload.arrayBuffer();
    assert.equal(upload.status, 403, `${who} uploading a photo`);
  });
}

test("the sample documents are there, so those refusals are not just missing documents", async () => {
  for (const path of EXISTING) {
    assert.ok(PATHS.includes(path), `${path} is tested`);
    const res = await fetch(`${DOCS}/${path}`, { headers: { Authorization: "Bearer owner" } });
    await res.arrayBuffer();
    assert.equal(res.status, 200, `${path} exists`);
  }
});

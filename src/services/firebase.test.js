// Which Firebase project the app talks to (docs/10-delivery/handover.md,
// rule 1). The Firebase modules are replaced, so nothing here connects.
jest.mock("firebase/app", () => ({ initializeApp: jest.fn((config) => ({ config })) }));
jest.mock("firebase/firestore", () => ({ getFirestore: jest.fn(() => "db"), connectFirestoreEmulator: jest.fn() }));
jest.mock("firebase/auth", () => ({ getAuth: jest.fn(() => "auth"), connectAuthEmulator: jest.fn() }));
jest.mock("firebase/storage", () => ({ getStorage: jest.fn(() => "storage"), connectStorageEmulator: jest.fn() }));

const startingEnv = process.env;

// Loads firebase.js afresh with these settings, and returns what it did.
function load(env) {
  process.env = { ...startingEnv, ...env };
  let result;
  jest.isolateModules(() => {
    const module = require("./firebase");
    result = {
      usingEmulators: module.usingEmulators,
      projectId: require("firebase/app").initializeApp.mock.calls[0][0].projectId,
      firestore: require("firebase/firestore").connectFirestoreEmulator.mock.calls,
      auth: require("firebase/auth").connectAuthEmulator.mock.calls,
      storage: require("firebase/storage").connectStorageEmulator.mock.calls,
    };
  });
  return result;
}

beforeEach(() => jest.clearAllMocks());
afterAll(() => {
  process.env = startingEnv;
});

test("local runs and tests use the demo project and the emulators on this computer", () => {
  for (const NODE_ENV of ["development", "test"]) {
    const result = load({ NODE_ENV, REACT_APP_FIREBASE_TARGET: "" });
    expect(result.usingEmulators).toBe(true);
    expect(result.projectId).toBe("demo-bitepilot");
    expect(result.firestore).toEqual([["db", "127.0.0.1", 8080]]);
    expect(result.auth).toEqual([["auth", "http://127.0.0.1:9099", { disableWarnings: true }]]);
    expect(result.storage).toEqual([["storage", "127.0.0.1", 9199]]);
    jest.clearAllMocks();
  }
});

test("only a production build, or asking for it on purpose, reaches the live project", () => {
  for (const env of [{ NODE_ENV: "production" }, { NODE_ENV: "development", REACT_APP_FIREBASE_TARGET: "live" }]) {
    const result = load(env);
    expect(result.usingEmulators).toBe(false);
    expect(result.projectId).toBe("order-sys-ba469");
    expect(result.firestore).toEqual([]);
    expect(result.auth).toEqual([]);
    expect(result.storage).toEqual([]);
    jest.clearAllMocks();
  }
});

test("any other target still uses the emulators", () => {
  expect(load({ NODE_ENV: "development", REACT_APP_FIREBASE_TARGET: "Live" }).projectId).toBe("demo-bitepilot");
});

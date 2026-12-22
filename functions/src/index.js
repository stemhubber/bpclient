// BitePilot server functions. Every change goes through `api` (pilot
// architecture, sections 2 and 5). `sweep` and `nightly` come in step 6.
// Written as ES modules and bundled to lib/index.js by build.mjs.
import { setGlobalOptions } from "firebase-functions/v2";
import { onRequest } from "firebase-functions/v2/https";
import { handle } from "./api.js";
import * as domain from "./domain.js";

// Johannesburg, so the database and the function sit together (decision A1).
setGlobalOptions({ region: "africa-south1", maxInstances: 10 });

export const api = onRequest(handle);

// Plain exports, so tests can check the exact bundled code. Firebase only
// deploys exports that are functions triggers, and ignores these.
export { domain, handle };

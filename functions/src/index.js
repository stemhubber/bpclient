// BitePilot server functions. Every change goes through `api` (pilot
// architecture, sections 2 and 5). `sweep` and `nightly` come in step 6.
const { setGlobalOptions } = require("firebase-functions/v2");
const { onRequest } = require("firebase-functions/v2/https");
const { handle } = require("./api");

// Johannesburg, so the database and the function sit together (decision A1).
setGlobalOptions({ region: "africa-south1", maxInstances: 10 });

exports.api = onRequest(handle);

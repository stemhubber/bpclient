const test = require("node:test");
const assert = require("node:assert/strict");
const { handle } = require("../lib/index.js");

function fakeResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test("health check answers ok", async () => {
  const res = fakeResponse();
  await handle({ method: "GET", path: "/health" }, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: true });
});

test("unknown addresses get the shared error form", async () => {
  const res = fakeResponse();
  await handle({ method: "POST", path: "/nothing" }, res);
  assert.equal(res.statusCode, 404);
  assert.deepEqual(Object.keys(res.body).sort(), ["code", "details", "message"]);
  assert.equal(res.body.code, "NOT_FOUND");
});

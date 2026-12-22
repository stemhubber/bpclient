// Request router for the `api` function. Each route arrives with its task in
// docs/10-delivery/handover.md, section 5.

// Every error uses one form: { code, message, details } (section 5).
function sendError(res, status, code, message, details = null) {
  res.status(status).json({ code, message, details });
}

async function handle(req, res) {
  if (req.method === "GET" && req.path === "/health") {
    res.status(200).json({ ok: true });
    return;
  }
  sendError(res, 404, "NOT_FOUND", "There is nothing at this address.");
}

module.exports = { handle, sendError };

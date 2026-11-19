// Every successful response uses the same shape:
//   { "success": true, "data": ..., "message"?: "..." }
// Errors (see middleware/errorHandler.js) use:
//   { "success": false, "error": { "message": "...", "details"?: [...] } }
function sendSuccess(res, data, { status = 200, message } = {}) {
  const body = { success: true, data };
  if (message) body.message = message;
  return res.status(status).json(body);
}

module.exports = { sendSuccess };

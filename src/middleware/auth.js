//enforcing API key autorizaton for the protected endpoints
function requireApiKey(req, res, next) {
  const key = req.header("x-api-key");
  const expected = process.env.API_KEY;

  if (!key || !expected || key !== expected) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

module.exports = { requireApiKey };

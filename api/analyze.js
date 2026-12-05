// GET /api/analyze?f=12e9&b=0.03&er=1&mr=1&n=1&mode=TE
const { analyze, parseQuery } = require('../backend/physics');
module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try { res.status(200).json(analyze(parseQuery(req.query || {}))); }
  catch (e) { res.status(400).json({ error: e.message }); }
};

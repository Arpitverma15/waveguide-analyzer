// GET /api/fields?f=12e9&b=0.03&er=1&mr=1&n=1&mode=TE&phase=0&ny=40&nz=120
const { fieldGrid, parseQuery } = require('../backend/physics');
module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const q = req.query || {};
    res.status(200).json(fieldGrid(parseQuery(q), { phase: Number(q.phase) || 0, ny: Number(q.ny) || 40, nz: Number(q.nz) || 120 }));
  } catch (e) { res.status(400).json({ error: e.message }); }
};

let windowEnds = 0;
const requests = new Map();

export const limitDiscovery = (req, res, next) => {
  const now = Date.now();
  if (now >= windowEnds) {
    requests.clear();
    windowEnds = now + 60_000;
  }
  const count = requests.get(req.user.id) || 0;
  if (count >= 12) {
    res.set("Retry-After", String(Math.ceil((windowEnds - now) / 1000)));
    return res.status(429).json({ message: "Please wait a minute before asking again." });
  }
  requests.set(req.user.id, count + 1);
  next();
};

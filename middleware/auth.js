const User = require("../models/User");

async function requireAuth(req, res, next) {
  try {
    const userId = req.session && req.session.userId;
    if (!userId) return res.status(401).json({ error: "Non authentifié" });

    const user = await User.findById(userId).select("email role");
    if (!user) return res.status(401).json({ error: "Session invalide" });

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(500).json({ error: "Utilisateur manquant dans la requête" });
  if (req.user.role !== "admin") return res.status(403).json({ error: "Accès admin requis" });
  return next();
}

module.exports = { requireAuth, requireAdmin };

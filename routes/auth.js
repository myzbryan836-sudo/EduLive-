const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { asyncHandler } = require("../middleware/asyncHandler");

const router = express.Router();

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPassword(password) {
  return typeof password === "string" && password.length >= 8;
}

router.get(
  "/me",
  asyncHandler(async (req, res) => {
    const userId = req.session && req.session.userId;
    if (!userId) return res.status(200).json({ user: null });

    const user = await User.findById(userId).select("email role");
    if (!user) return res.status(200).json({ user: null });

    return res.json({ user });
  })
);

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};

    if (!isValidEmail(email)) return res.status(400).json({ error: "Email invalide" });
    if (!isValidPassword(password)) return res.status(400).json({ error: "Mot de passe trop court (>= 8)" });

    const existing = await User.findOne({ email }).select("_id");
    if (existing) return res.status(409).json({ error: "Email déjà utilisé" });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, password: hash, role: "user" });

    req.session.userId = user._id.toString();
    return res.status(201).json({ ok: true, role: user.role });
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!isValidEmail(email)) return res.status(400).json({ error: "Email invalide" });
    if (typeof password !== "string" || password.length === 0) return res.status(400).json({ error: "Mot de passe requis" });

    const user = await User.findOne({ email }).select("password role");
    if (!user) return res.status(400).json({ error: "Utilisateur introuvable" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ error: "Mot de passe incorrect" });

    req.session.userId = user._id.toString();
    return res.json({ ok: true, role: user.role });
  })
);

router.post(
  "/logout",
  asyncHandler(async (req, res) => {
    if (!req.session) return res.sendStatus(204);
    req.session.destroy(() => res.sendStatus(204));
  })
);

module.exports = router;

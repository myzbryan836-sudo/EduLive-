const express = require("express");
const User = require("../models/User");
const { asyncHandler } = require("../middleware/asyncHandler");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.get(
  "/users",
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const users = await User.find().select("email role").sort({ email: 1 });
    return res.json(users);
  })
);

module.exports = router;

const express = require("express");
const router = express.Router();
const User = require("../models/User");

// Simple email + password login (no hashing for now)
router.post("/login", async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ error: "Email, password, and role are required" });
  }

  try {
    const user = await User.findOne({ email });
    if (!user || user.password !== password) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (user.role !== role) {
      return res.status(403).json({ error: "Selected role does not match this account" });
    }

    // In a real app you would sign a JWT here.
    res.json({
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;


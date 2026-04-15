const express = require("express");
const router = express.Router();
const User = require("../models/User");

// Simple email + password login (no hashing for now)
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const user = await User.findOne({ email });
    if (!user || user.password !== password) {
      return res.status(401).json({ error: "Invalid credentials" });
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


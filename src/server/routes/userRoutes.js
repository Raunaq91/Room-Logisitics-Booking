const express = require("express");
const router = express.Router();
const User = require("../models/User");
const { permit } = require("../middlewares/permissionMiddleware");
const { seedDefaultPermissions } = require("../services/permissionService");

// Function to seed users
const seedUsers = async () => {
  const defaultUsers = [
    { fullName: "Admin User", email: "admin@example.com", password: "admin123", role: "ADMIN" },
    { fullName: "Saransh Thanik", email: "saranshthanik@gmail.com", password: "Saranshthanik", role: "FACULTY" },
    { fullName: "Jane Smith", email: "jane@example.com", password: "jane123", role: "STUDENT" },
    { fullName: "Bob Johnson", email: "bob@example.com", password: "bob123", role: "STUDENT" },
    { fullName: "Maintenance User", email: "maintenance@example.com", password: "maintenance123", role: "MAINTENANCE" }
  ];

  let created = 0;
  let skipped = 0;

  for (const userData of defaultUsers) {
    const existing = await User.findOne({ email: userData.email });
    if (existing) {
      skipped += 1;
      continue;
    }
    await User.create(userData);
    created += 1;
  }

  return { created, skipped };
};

// Register User
router.post("/register", async (req, res) => {
  try {
    const user = await User.create(req.body);
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Seed sample users
router.post("/seed", async (req, res) => {
  try {
    const result = await seedUsers();
    // Seed permissions after user seed
    await seedDefaultPermissions();

    res.json({ ...result, permissionsSeeded: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Seed permissions only
router.post("/seed-permissions", async (req, res) => {
  try {
    await seedDefaultPermissions();
    res.json({ permissionsSeeded: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get All Users
router.get("/", permit("users", "READ"), async (req, res) => {
  const users = await User.find();
  res.json(users);
});

module.exports = router;
module.exports.seedUsers = seedUsers;
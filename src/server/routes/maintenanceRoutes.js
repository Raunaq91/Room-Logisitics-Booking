const express = require("express");
const router = express.Router();
const Maintenance = require("../models/maintenance");
const { permit } = require("../middlewares/permissionMiddleware");

// Create maintenance record
router.post("/create", permit("maintenance", "WRITE"), async (req, res) => {
  try {
    const maintenance = await Maintenance.create(req.body);
    res.json(maintenance);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all maintenance records
router.get("/", permit("maintenance", "READ"), async (req, res) => {
  const records = await Maintenance.find().populate("room");
  res.json(records);
});

module.exports = router;


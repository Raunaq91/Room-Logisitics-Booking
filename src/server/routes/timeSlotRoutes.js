const express = require("express");
const router = express.Router();
const TimeSlot = require("../models/timeSlot");
const { permit } = require("../middlewares/permissionMiddleware");

// Create time slot
router.post("/add", permit("timeslots", "WRITE"), async (req, res) => {
  try {
    const slot = await TimeSlot.create(req.body);
    res.json(slot);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Seed sample time slots
router.post("/seed", async (req, res) => {
  try {
    const defaultSlots = [
      { startTime: "09:00", endTime: "10:00" },
      { startTime: "10:00", endTime: "11:00" },
      { startTime: "11:00", endTime: "12:00" },
      { startTime: "12:00", endTime: "13:00" },
      { startTime: "13:00", endTime: "14:00" },
      { startTime: "14:00", endTime: "15:00" },
      { startTime: "15:00", endTime: "16:00" },
      { startTime: "16:00", endTime: "17:00" }
    ];

    let created = 0;
    let skipped = 0;

    for (const slot of defaultSlots) {
      const existing = await TimeSlot.findOne(slot);
      if (existing) {
        skipped += 1;
        continue;
      }
      await TimeSlot.create(slot);
      created += 1;
    }

    res.json({ created, skipped });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all time slots
router.get("/", permit("timeslots", "READ"), async (req, res) => {
  const slots = await TimeSlot.find();
  res.json(slots);
});

module.exports = router;


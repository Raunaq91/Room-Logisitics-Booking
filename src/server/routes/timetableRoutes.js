const express = require("express");
const router = express.Router();
const Timetable = require("../models/timetable");
const { permit } = require("../middlewares/permissionMiddleware");

// Get all timetables
router.get("/", permit("timeslots", "READ"), async (req, res) => {
  const timetables = await Timetable.find().populate("room").populate("faculty");
  res.json(timetables);
});

// Create timetable entry
router.post("/", permit("timeslots", "WRITE"), async (req, res) => {
  try {
    const timetable = await Timetable.create(req.body);
    res.json(timetable);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update timetable entry
router.put("/:id", permit("timeslots", "WRITE"), async (req, res) => {
  try {
    const timetable = await Timetable.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(timetable);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete timetable entry
router.delete("/:id", permit("timeslots", "WRITE"), async (req, res) => {
  try {
    await Timetable.findByIdAndDelete(req.params.id);
    res.json({ message: "Timetable entry deleted" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
const express = require("express");
const router = express.Router();
const Course = require("../models/course");
const { permit } = require("../middlewares/permissionMiddleware");

// Get all course names
router.get("/", permit("courses", "READ"), async (req, res) => {
  try {
    const courses = await Course.find().sort({ name: 1 });
    res.json(courses);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Create a course name (admin and faculty only)
router.post("/", permit("courses", "WRITE"), async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ error: "Course name is required." });
    }

    const existing = await Course.findOne({ name: name.trim() });
    if (existing) {
      return res.status(409).json({ error: "Course name already exists." });
    }

    const course = await Course.create({ name: name.trim() });
    res.json(course);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;

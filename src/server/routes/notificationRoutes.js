const express = require("express");
const router = express.Router();
const Notification = require("../models/notification");
const { permit } = require("../middlewares/permissionMiddleware");

// Create notification
router.post("/create", permit("notifications", "WRITE"), async (req, res) => {
  try {
    const notification = await Notification.create(req.body);
    res.json(notification);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all notifications
router.get("/", permit("notifications", "READ"), async (req, res) => {
  const notifications = await Notification.find().populate("user");
  res.json(notifications);
});

// Get notifications for a specific user
router.get("/user/:userId", permit("notifications", "READ"), async (req, res) => {
  const notifications = await Notification.find({
    user: req.params.userId
  }).populate("user");
  res.json(notifications);
});

// Mark as read
router.patch("/:id/read", async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    res.json(notification);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;


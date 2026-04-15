const express = require("express");
const router = express.Router();
const EquipmentRequest = require("../models/equipmentRequest");
const { permit } = require("../middlewares/permissionMiddleware");

router.post("/create", permit("equipmentRequests", "WRITE"), async (req, res) => {
  try {
    const user = req.user;
    if (!user || !["ADMIN", "FACULTY"].includes(user.role)) {
      return res.status(403).json({ error: "Only faculty and admin can create equipment requests." });
    }

    const payload = {
      requestedBy: user._id,
      requestedByName: user.fullName || user.name || "Unknown",
      requestedByEmail: user.email || "",
      eventName: req.body.eventName,
      eventDate: req.body.eventDate,
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      room: req.body.room,
      roomName: req.body.roomName,
      items: req.body.items,
      additionalNotes: req.body.additionalNotes,
      priority: req.body.priority || "NORMAL"
    };

    const equipmentRequest = await EquipmentRequest.create(payload);
    res.json(equipmentRequest);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/", permit("equipmentRequests", "READ"), async (req, res) => {
  try {
    const records = await EquipmentRequest.find()
      .populate("requestedBy")
      .populate("room");
    res.json(records);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put("/accept/:id", permit("equipmentRequests", "WRITE"), async (req, res) => {
  try {
    const request = await EquipmentRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ error: "Request not found" });
    }

    request.status = "ACCEPTED";
    request.actedBy = req.user?._id;
    request.actedByName = req.user?.fullName || req.user?.name || "Unknown";
    request.actedByEmail = req.user?.email || "";
    request.actedAt = new Date();
    request.responseMessage = req.body.responseMessage || "Accepted by maintenance";

    await request.save();
    res.json(request);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put("/reject/:id", permit("equipmentRequests", "WRITE"), async (req, res) => {
  try {
    const request = await EquipmentRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ error: "Request not found" });
    }

    request.status = "REJECTED";
    request.actedBy = req.user?._id;
    request.actedByName = req.user?.fullName || req.user?.name || "Unknown";
    request.actedByEmail = req.user?.email || "";
    request.actedAt = new Date();
    request.responseMessage = req.body.responseMessage || "Rejected by maintenance";

    await request.save();
    res.json(request);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;

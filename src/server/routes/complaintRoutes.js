const express = require("express");
const router = express.Router();
const Complaint = require("../models/complaint");
const Room = require("../models/room");
const { permit } = require("../middlewares/permissionMiddleware");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads', 'complaints');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

async function markRoomUnderMaintenance(roomName) {
  if (!roomName) return;
  const room = await Room.findOne({ roomName: roomName.trim() });
  if (!room) return;
  if (room.status !== "UNDER MAINTENANCE") {
    room.status = "UNDER MAINTENANCE";
    await room.save();
  }
}

async function restoreRoomIfNoOpenComplaints(roomName) {
  if (!roomName) return;
  const remaining = await Complaint.countDocuments({
    roomName: roomName.trim(),
    complaintStatus: { $in: ["OPEN", "IN_PROGRESS"] }
  });
  if (remaining === 0) {
    const room = await Room.findOne({ roomName: roomName.trim() });
    if (!room) return;
    room.status = "AVAILABLE";
    await room.save();
  }
}

// Create complaint
router.post("/create", permit("complaints", "WRITE"), async (req, res) => {
  try {
    const complaint = await Complaint.create(req.body);
    await markRoomUnderMaintenance(complaint.roomName);
    res.json(complaint);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Create equipment failure complaint (admin, faculty, students)
router.post("/equipment-failure", permit("complaints", "WRITE"), upload.array('photos', 5), async (req, res) => {
  try {
    const { complaintInfo, roomName, messageText, priority } = req.body;
    if (!complaintInfo || typeof complaintInfo !== "string") {
      return res.status(400).json({ error: "Complaint information is required." });
    }
    if (!roomName || typeof roomName !== "string" || !roomName.trim()) {
      return res.status(400).json({ error: "Room name is required." });
    }

    const wordCount = complaintInfo.trim().split(/\s+/).filter(Boolean).length;
    if (wordCount > 100) {
      return res.status(400).json({ error: "Complaint must be 100 words or fewer." });
    }

    const photoPaths = req.files ? req.files.map(file => `/uploads/complaints/${file.filename}`) : [];

    const complaintData = {
      complaintInfo: complaintInfo.trim(),
      roomName: roomName.trim(),
      messageText: messageText?.trim() || "",
      priority: priority || "Normal",
      photos: photoPaths,
      user: req.user?._id,
      fullName: req.user?.fullName || "Unknown User"
    };

    const complaint = await Complaint.create(complaintData);
    await markRoomUnderMaintenance(complaint.roomName);
    res.json(complaint);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all complaints
router.get("/", permit("complaints", "READ"), async (req, res) => {
  const complaints = await Complaint.find().populate("user").populate("resolvedBy");
  res.json(complaints);
});

// Update complaint status
router.patch("/:id/status", permit("complaints", "WRITE"), upload.array('repairedPhotos', 5), async (req, res) => {
  try {
    if (!["ADMIN", "MAINTENANCE"].includes(req.user.role)) {
      return res.status(403).json({ error: "Only admin or maintenance staff can mark complaints completed." });
    }

    const complaintDoc = await Complaint.findById(req.params.id);
    if (!complaintDoc) {
      return res.status(404).json({ error: "Complaint not found." });
    }

    const updateData = { complaintStatus: req.body.complaintStatus };

    if (req.body.complaintStatus === "RESOLVED") {
      const now = new Date();
      const ageMs = now - new Date(complaintDoc.createdAt);
      const isDelayRequired = ageMs > 24 * 60 * 60 * 1000;

      updateData.resolvedBy = req.user._id;
      updateData.resolvedAt = now;

      // Handle repaired photos - mandatory for resolution
      const repairedPhotoPaths = req.files ? req.files.map(file => `/uploads/complaints/${file.filename}`) : [];
      if (repairedPhotoPaths.length === 0) {
        return res.status(400).json({ error: "At least one repaired photo is required to mark the complaint as resolved." });
      }
      updateData.repairedPhotos = repairedPhotoPaths;

      if (isDelayRequired && !req.body.delayReason?.trim()) {
        return res.status(400).json({ error: "Delay reason is required when a complaint takes more than one day to resolve." });
      }

      if (req.body.delayReason) {
        const delayReason = req.body.delayReason.trim();
        const wordCount = delayReason.split(/\s+/).filter(Boolean).length;

        if (wordCount > 100) {
          return res.status(400).json({ error: "Delay reason must be 100 words or fewer." });
        }

        updateData.delayReason = delayReason;
      }
    }

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate("user").populate("resolvedBy");

    if (complaint && req.body.complaintStatus === "RESOLVED") {
      await restoreRoomIfNoOpenComplaints(complaint.roomName);
    }

    res.json(complaint);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;


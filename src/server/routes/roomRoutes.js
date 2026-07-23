const express = require("express");
const router = express.Router();
const multer = require("multer");
const Room = require("../models/Room");
const { permit } = require("../middlewares/permissionMiddleware");
const Booking = require("../models/Booking");
const upload = multer({ storage: multer.memoryStorage() });
const VALID_ROOM_TYPES = [
  "CLASSROOM",
  "LAB",
  "AUDITORIUM",
  "BACK_GROUND",
  "FRONT_GROUND"
];

function normalizeStatus(value) {
  if (!value) return "AVAILABLE";
  const status = String(value).trim().toUpperCase().replace(/_/g, " ");
  if (status === "BOOKED") return "BOOKED";
  return "AVAILABLE";
}

// Add Room
router.post("/add", permit("rooms", "WRITE"), async (req, res) => {
  try {
    const payload = {
      roomName: req.body.roomName,
      roomType: req.body.roomType,
      capacity: req.body.capacity,
      status: normalizeStatus(req.body.status)
    };
    const room = await Room.create(payload);
    res.json(room);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Seed sample rooms (idempotent by roomName)
router.post("/seed", permit("rooms", "WRITE"), async (req, res) => {
  try {
    const defaultRooms = [
      {
        roomName: "Computer Lab 1",
        roomType: "LAB",
        capacity: 60,
        status: "AVAILABLE"
      },
      {
        roomName: "Seminar Hall 1",
        roomType: "AUDITORIUM",
        capacity: 90,
        status: "AVAILABLE"
      },
      {
        roomName: "Classroom 101",
        roomType: "CLASSROOM",
        capacity: 45,
        status: "AVAILABLE"
      },
      {
        roomName: "Classroom 102",
        roomType: "CLASSROOM",
        capacity: 45,
        status: "AVAILABLE"
      },
      {
        roomName: "Back Ground",
        roomType: "BACK_GROUND",
        capacity: 300,
        status: "AVAILABLE"
      },
      {
        roomName: "Front Ground",
        roomType: "FRONT_GROUND",
        capacity: 300,
        status: "AVAILABLE"
      }
    ];

    const roomsToSeed = Array.isArray(req.body?.rooms)
      ? req.body.rooms
      : defaultRooms;

    let created = 0;
    let skipped = 0;

    for (const r of roomsToSeed) {
      if (!r?.roomName) continue;
      const existing = await Room.findOne({ roomName: r.roomName });
      if (existing) {
        skipped += 1;
        continue;
      }
      await Room.create({
        roomName: r.roomName,
        roomType: r.roomType,
        capacity: r.capacity,
        status: normalizeStatus(r.status)
      });
      created += 1;
    }

    res.json({ created, skipped });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Import rooms from CSV file
// Headers expected: roomName,roomType,capacity,status
router.post("/import-csv", permit("rooms", "WRITE"), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "CSV file is required" });
    }

    const csvText = req.file.buffer.toString("utf-8");
    const lines = csvText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      return res.status(400).json({ error: "CSV must contain header and data rows" });
    }

    const headers = lines[0].split(",").map((h) => h.trim());
    const requiredHeaders = ["roomName", "roomType", "capacity", "status"];
    const hasAllHeaders = requiredHeaders.every((h) => headers.includes(h));
    if (!hasAllHeaders) {
      return res.status(400).json({
        error: "Invalid CSV headers. Use: roomName,roomType,capacity,status"
      });
    }

    let created = 0;
    let skipped = 0;

    for (let i = 1; i < lines.length; i += 1) {
      const cols = lines[i].split(",").map((c) => c.trim());
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = cols[idx];
      });

      if (!row.roomName) {
        skipped += 1;
        continue;
      }

      const exists = await Room.findOne({ roomName: row.roomName });
      if (exists) {
        skipped += 1;
        continue;
      }

      const roomType = String(row.roomType || "").toUpperCase();
      if (!VALID_ROOM_TYPES.includes(roomType)) {
        skipped += 1;
        continue;
      }

      const capacity = Number(row.capacity);
      if (!capacity || Number.isNaN(capacity)) {
        skipped += 1;
        continue;
      }

      await Room.create({
        roomName: row.roomName,
        roomType,
        capacity,
        status: normalizeStatus(row.status)
      });
      created += 1;
    }

    res.json({ created, skipped });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get All Rooms
router.get("/", permit("rooms", "READ"), async (req, res) => {
  try {
    const rooms = await Room.find();
    const bookings = await Booking.find({ status: "APPROVED" }).populate("user");
    const timeSlots = await require("../models/timeSlot").find();

    // Create a map of room availability
    const roomAvailability = {};

    // Initialize all rooms as available
    rooms.forEach(room => {
      roomAvailability[room._id] = {
        status: room.status === "AVAILABLE" ? "AVAILABLE" : room.status,
        bookedSlots: []
      };
    });

    // Group bookings by room and date
    const today = new Date().toDateString();
    const roomBookingsToday = {};

    bookings.forEach(booking => {
      const bookingDateStr = booking.bookingDate.toDateString();
      if (bookingDateStr === today) {
        if (!roomBookingsToday[booking.room]) {
          roomBookingsToday[booking.room] = [];
        }
        roomBookingsToday[booking.room].push(booking.slot);
        if (roomAvailability[booking.room]) {
          roomAvailability[booking.room].bookedSlots.push({
            slot: booking.slot,
            date: booking.bookingDate,
            user: booking.user,
            bookingStatus: booking.status
          });
        }
      }
    });

    // Check if all time slots are booked for each room
    Object.keys(roomBookingsToday).forEach(roomId => {
      const bookedSlots = roomBookingsToday[roomId];
      const totalSlots = timeSlots.length;
      if (bookedSlots.length >= totalSlots) {
        roomAvailability[roomId].status = "BOOKED";
      }
    });

    // Attach availability info to rooms
    const roomsWithAvailability = rooms.map(room => ({
      ...room.toObject(),
      availability: roomAvailability[room._id]
    }));

    res.json(roomsWithAvailability);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update room by id
router.put("/:id", permit("rooms", "WRITE"), async (req, res) => {
  try {
    const { roomName, roomType, capacity, status } = req.body;
    const updateData = {};

    if (roomName) updateData.roomName = roomName;
    if (roomType) updateData.roomType = roomType;
    if (capacity) updateData.capacity = capacity;
    if (status) updateData.status = normalizeStatus(status);

    const updatedRoom = await Room.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedRoom) {
      return res.status(404).json({ error: "Room not found" });
    }

    res.json(updatedRoom);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Migrate rooms: Change all UNDER_MAINTENANCE status to AVAILABLE
router.post("/migrate/fix-maintenance", permit("rooms", "WRITE"), async (req, res) => {
  try {
    const result = await Room.updateMany(
      { status: "UNDER_MAINTENANCE" },
      { $set: { status: "AVAILABLE" } }
    );

    res.json({
      message: "Migration complete",
      modifiedCount: result.modifiedCount,
      matchedCount: result.matchedCount
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete room by id
router.delete("/:id", permit("rooms", "WRITE"), async (req, res) => {
  try {
    const deletedRoom = await Room.findByIdAndDelete(req.params.id);
    if (!deletedRoom) {
      return res.status(404).json({ error: "Room not found" });
    }
    res.json({ message: "Room removed successfully" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
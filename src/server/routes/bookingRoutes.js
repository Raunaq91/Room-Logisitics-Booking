const express = require("express");
const router = express.Router();
const Booking = require("../models/Booking");
const Room = require("../models/room");
const Timetable = require("../models/timetable");
const mongoose = require("mongoose");
const { permit } = require("../middlewares/permissionMiddleware");

// Create Booking
router.post("/create", permit("bookings", "WRITE"), async (req, res) => {
  try {
    const { user, room, slot, purpose, bookingDate } = req.body;

    const roomDoc = await Room.findById(room);
    if (!roomDoc) {
      return res.status(404).json({ error: "Selected room not found." });
    }

    // Parse slot times
    const [startTime, endTime] = slot.split('-');

    // Check if booking time is in the past
    const now = new Date();
    const bookingDateTime = new Date(bookingDate);
    const [hours, minutes] = startTime.split(':').map(Number);
    bookingDateTime.setHours(hours, minutes, 0, 0);

    if (bookingDateTime < now) {
      return res.status(400).json({ error: "Cannot book a room for a past date or time. Please select a future date and time." });
    }

    // Get day of week
    const date = new Date(bookingDate);
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const dayOfWeek = days[date.getDay()];

    // Check for timetable conflict
    const conflictingTimetable = await Timetable.findOne({
      room: room,
      dayOfWeek: dayOfWeek,
      $or: [
        { startTime: { $lt: endTime }, endTime: { $gt: startTime } }
      ]
    });

    if (conflictingTimetable) {
      return res.status(409).json({
        error: "This slot conflicts with scheduled class time in the timetable"
      });
    }

    // Check for double booking: ensure no existing booking for same room, slot, and date that is not rejected
    const existingBooking = await Booking.findOne({
      room: room,
      slot: slot,
      bookingDate: new Date(bookingDate),
      status: { $in: ["PENDING", "APPROVED"] }
    });

    if (existingBooking) {
      return res.status(409).json({
        error: "Room is already booked for this slot and date"
      });
    }

    const booking = await Booking.create([{ user, room, slot, purpose, bookingDate }]);
    res.json(booking[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get All Bookings
router.get("/", permit("bookings", "READ"), async (req, res) => {
  const bookings = await Booking.find()
    .populate("user")
    .populate("room");
  res.json(bookings);
});

// Approve Booking
router.put("/approve/:id", permit("bookings", "WRITE"), async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findByIdAndUpdate(
      id,
      { status: "APPROVED" },
      { new: true }
    ).populate("user").populate("room");

    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    res.json(booking);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Decline Booking
router.put("/decline/:id", permit("bookings", "WRITE"), async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findByIdAndUpdate(
      id,
      { status: "REJECTED" },
      { new: true }
    ).populate("user").populate("room");

    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    res.json(booking);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema({
  roomName: String,
  roomType: {
    type: String,
    enum: ["CLASSROOM", "LAB", "AUDITORIUM", "BACK_GROUND", "FRONT_GROUND"]
  },
  capacity: Number,
  status: {
    type: String,
    enum: ["AVAILABLE", "BOOKED", "UNDER MAINTENANCE"],
    default: "AVAILABLE"
  }
});

module.exports = mongoose.models.Room || mongoose.model('Room', roomSchema);
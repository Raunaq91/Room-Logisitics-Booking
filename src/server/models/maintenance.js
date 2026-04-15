const mongoose = require("mongoose");

const maintenanceSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room" },
    roomName: String,
    complaintInfo: String
  },
  { timestamps: true }
);

module.exports = mongoose.model("Maintenance", maintenanceSchema);


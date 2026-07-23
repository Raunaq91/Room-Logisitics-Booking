const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema(
  {
    complaintInfo: { type: String, required: true },
    complaintStatus: {
      type: String,
      enum: ["OPEN", "IN_PROGRESS", "RESOLVED"],
      default: "OPEN"
    },
    priority: {
      type: String,
      enum: ["Low", "Normal", "High", "Urgent"],
      default: "Normal"
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    fullName: String,
    roomName: { type: String, required: true },
    messageText: String,
    photos: [{ type: String }], // Array of photo file paths
    repairedPhotos: [{ type: String }], // Array of repaired photo file paths
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    resolvedAt: Date,
    delayReason: String
  },
  { timestamps: true }
);

module.exports = mongoose.model("Complaint", complaintSchema);


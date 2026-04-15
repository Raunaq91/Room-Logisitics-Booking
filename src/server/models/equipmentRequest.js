const mongoose = require("mongoose");

const equipmentRequestSchema = new mongoose.Schema(
  {
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    requestedByName: String,
    requestedByEmail: String,
    eventName: { type: String, required: true },
    eventDate: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
    roomName: String,
    items: [
      {
        itemName: String,
        quantity: { type: Number, min: 1, default: 1 },
        specialInstructions: String,
        otherText: String
      }
    ],
    additionalNotes: String,
    priority: {
      type: String,
      enum: ["NORMAL", "URGENT"],
      default: "NORMAL"
    },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REJECTED"],
      default: "PENDING"
    },
    actedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    actedByName: String,
    actedByEmail: String,
    actedAt: Date,
    responseMessage: String
  },
  { timestamps: true }
);

module.exports = mongoose.model("EquipmentRequest", equipmentRequestSchema);

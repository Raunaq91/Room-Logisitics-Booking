const mongoose = require("mongoose");

const permissionSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["ADMIN", "FACULTY", "STUDENT"],
      required: true
    },
    resource: {
      type: String,
      required: true
    },
    access: {
      type: String,
      enum: ["NONE", "READ", "WRITE"],
      required: true,
      default: "NONE"
    }
  },
  { timestamps: true }
);

permissionSchema.index({ role: 1, resource: 1 }, { unique: true });

module.exports = mongoose.model("Permission", permissionSchema);

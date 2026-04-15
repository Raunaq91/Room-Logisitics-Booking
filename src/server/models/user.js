const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  fullName: String,
  email: { type: String, unique: true },
  password: String,
  role: {
    type: String,
    enum: ["ADMIN", "FACULTY", "STUDENT", "MAINTENANCE"]
  }
});

module.exports = mongoose.model("User", userSchema);
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(express.json());
app.use(cors());
app.use('/uploads', express.static('uploads'));

// Connect MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("MongoDB Connected");
    const { seedDefaultPermissions } = require("./services/permissionService");
    const { seedUsers } = require("./routes/userRoutes");
    await seedUsers();
    console.log("User data seeded");
    await seedDefaultPermissions();
    console.log("Permission data seeded/updated");

    // Seed sample timetable
    //const Timetable = require("./models/timetable");
    //const Room = require("./models/room");
    //const User = require("./models/user");

    //const sampleRoom = await Room.findOne({ name: "Lab 101" });
    // const sampleFaculty = await User.findOne({ role: "FACULTY" });

    // if (sampleRoom && sampleFaculty) {
      // const existing = await Timetable.findOne({ room: sampleRoom._id, dayOfWeek: "Monday", startTime: "09:00" });
      // if (!existing) {
    //     await Timetable.create({
    //       room: sampleRoom._id,
    //       dayOfWeek: "Monday",
    //       startTime: "09:00",
    //       endTime: "10:00",
    //       course: "Computer Science 101",
    //       faculty: sampleFaculty._id
    //     });
    //     console.log("Sample timetable seeded");
    //   }
    // }
  })
  .catch((err) => console.log(err));

// Auth + permission assignment
const { attachUser } = require("./middlewares/permissionMiddleware");
app.use(attachUser);

// Routes
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/rooms", require("./routes/roomRoutes"));
app.use("/api/bookings", require("./routes/bookingRoutes"));
app.use("/api/timeslots", require("./routes/timeSlotRoutes"));
app.use("/api/timetables", require("./routes/timetableRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/maintenance", require("./routes/maintenanceRoutes"));
app.use("/api/equipment-requests", require("./routes/equipmentRequestRoutes"));
app.use("/api/complaints", require("./routes/complaintRoutes"));
app.use("/api/auth", require("./routes/authRoutes"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
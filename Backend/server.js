// backend/server.js
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

// ✅ Fix for fetch in Node.js < 18
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

const app = express();
app.use(cors());
app.use(bodyParser.json());

// ✅ MongoDB connection
mongoose
  .connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB error:", err));

// ✅ User Schema
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String, // ⚠️ use bcrypt in production!
  phone: { type: String, unique: true },
});
const User = mongoose.model("User", userSchema);

// ✅ OTP Schema
const otpSchema = new mongoose.Schema({
  phone: { type: String, required: true },
  otp: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 180 }, // ⏳ auto delete in 3 min
});
const Otp = mongoose.model("Otp", otpSchema);

// ✅ Send OTP
app.post("/send-otp", async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: "Phone is required" });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  try {
    console.log("📞 Sending OTP to:", phone, "Generated OTP:", otp);

    await Otp.findOneAndUpdate(
      { phone },
      { otp, createdAt: new Date() },
      { upsert: true, new: true }
    );

    // ✅ 2Factor API request
    const url = `https://2factor.in/API/V1/${process.env.TWOFACTOR_API_KEY}/SMS/${phone}/${otp}`;
    console.log("🌐 API Request:", url);

    const response = await fetch(url);
    const data = await response.json();

    if (data.Status === "Success") {
      return res.json({ success: true, message: "OTP sent successfully!" });
    } else {
      return res.status(400).json({ success: false, message: data.Details || "Failed to send OTP" });
    }
  } catch (err) {
    console.error("❌ Send OTP Error:", err.message);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});

// ✅ Verify OTP
app.post("/verify-otp", async (req, res) => {
  const { name, email, password, phone, otp } = req.body;

  if (!phone || !otp) {
    return res.status(400).json({ success: false, message: "Phone & OTP required" });
  }

  try {
    const record = await Otp.findOne({ phone });

    if (!record) {
      return res.status(400).json({ success: false, message: "OTP not found or expired" });
    }

    const isExpired = Date.now() - record.createdAt.getTime() > 3 * 60 * 1000;
    if (isExpired) {
      await Otp.deleteOne({ phone });
      return res.status(400).json({ success: false, message: "OTP expired" });
    }

    if (record.otp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    // ✅ Save or update user after successful OTP
    await User.findOneAndUpdate(
      { phone },
      { name, email, password, phone },
      { upsert: true, new: true }
    );

    await Otp.deleteOne({ phone }); // cleanup OTP
    res.json({ success: true, message: "OTP verified successfully!" });
  } catch (err) {
    console.error("❌ Verify OTP Error:", err.message);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});

// ✅ Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

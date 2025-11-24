const express = require("express");
const router = express.Router();
const db = require("../config/db");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const bcrypt = require("bcrypt");

// Email transporter (using Gmail)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER, // your Gmail
    pass: process.env.EMAIL_PASS  // your App Password
  },
});

// Step 1️⃣ - User submits username + password, OTP is sent
router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const [[user]] = await db.query("SELECT * FROM users WHERE username=?", [username]);
    if (!user) return res.status(404).json({ message: "User not found" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Invalid password" });

    if (!user.email) {
      return res.status(400).json({ message: "No email found for this user. Please contact boss." });
    }

    // Generate a 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000);
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Save OTP in DB (temporary)
    await db.query("UPDATE users SET otp=?, otp_expiry=? WHERE id=?", [otp, otpExpiry, user.id]);

    // Send OTP via email
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: "FortiPOS Login OTP",
      text: `Your OTP code is ${otp}. It will expire in 5 minutes.`,
    });

    res.json({ message: "OTP sent to your email", username });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Step 2️⃣ - User submits OTP
router.post("/verify-otp", async (req, res) => {
  const { username, otp } = req.body;
  try {
    const [[user]] = await db.query("SELECT * FROM users WHERE username=?", [username]);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.otp !== otp) return res.status(400).json({ message: "Invalid OTP" });
    if (new Date() > new Date(user.otp_expiry)) {
      return res.status(400).json({ message: "OTP expired" });
    }

    // OTP is valid — clear it and issue token
    await db.query("UPDATE users SET otp=NULL, otp_expiry=NULL WHERE id=?", [user.id]);

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({
      message: "OTP verified successfully",
      token,
      user: { id: user.id, username: user.username, role: user.role }
    });
  } catch (err) {
    console.error("OTP verification error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;

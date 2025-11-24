const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Temporary in-memory store (replace with DB in real app)
let otpStore = {};

// ✅ SEND OTP
router.post('/send', async (req, res) => {
  const { email } = req.body;

  if (!email) return res.status(400).json({ message: 'Email required' });

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  // Save OTP in memory for 5 minutes
  otpStore[email] = { otp, expires: Date.now() + 5 * 60 * 1000 };

  // Configure your email sender
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'your_email@gmail.com',
      pass: 'your_app_password' // Use Gmail app password, not normal password
    }
  });

  const mailOptions = {
    from: '"FortiPOS Security" <your_email@gmail.com>',
    to: email,
    subject: 'Your OTP Code',
    text: `Your FortiPOS OTP is: ${otp}. It will expire in 5 minutes.`
  };

  try {
    await transporter.sendMail(mailOptions);
    res.json({ message: 'OTP sent successfully!' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send OTP', error });
  }
});

// ✅ VERIFY OTP
router.post('/verify', (req, res) => {
  const { email, otp } = req.body;
  const record = otpStore[email];

  if (!record) return res.status(400).json({ message: 'No OTP found for this email' });
  if (Date.now() > record.expires) return res.status(400).json({ message: 'OTP expired' });
  if (record.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

  delete otpStore[email];
  res.json({ message: 'OTP verified successfully!' });
});

module.exports = router;

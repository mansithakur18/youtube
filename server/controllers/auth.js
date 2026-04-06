import mongoose from "mongoose";
import users from "../Modals/Auth.js";

export const login = async (req, res) => {
  const { email, name, image } = req.body;

  try {
    const existingUser = await users.findOne({ email });

    if (!existingUser) {
      const newUser = await users.create({ email, name, image });
      return res.status(201).json({ result: newUser });
    } else {
      return res.status(200).json({ result: existingUser });
    }
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
export const updateprofile = async (req, res) => {
  const { id: _id } = req.params;
  const { channelname, description } = req.body;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(500).json({ message: "User unavailable..." });
  }
  try {
    const updatedata = await users.findByIdAndUpdate(
      _id,
      {
        $set: {
          channelname: channelname,
          description: description,
        },
      },
      { new: true }
    );
    return res.status(201).json(updatedata);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

import nodemailer from "nodemailer";

const southStates = ["Tamil Nadu", "Kerala", "Karnataka", "Andhra Pradesh", "Telangana"];
const otpStore = new Map();

export const sendOTP = async (req, res) => {
  const { email, state } = req.body;
  
  if (!email || !state) return res.status(400).json({ message: "Email and state required" });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  otpStore.set(email, otp);
  setTimeout(() => otpStore.delete(email), 5 * 60 * 1000);

  if (southStates.includes(state)) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      });
      if(process.env.EMAIL_USER) {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: email,
          subject: "Your OTP for Login",
          text: `Your OTP is ${otp}`,
        });
        console.log("OTP sent via EMAIL to South user");
      } else {
        console.log("Mock EMAIL OTP for South user:", otp);
      }
    } catch(err) { console.log(err); }
  } else {
    console.log(`[SIMULATED SMS to ${email} - Non-South state]: Your OTP is ${otp}`);
  }

  const existingUser = await users.findOne({ email });
  if (existingUser) {
    existingUser.state = state;
    await existingUser.save();
  }
  res.status(200).json({ message: "OTP sent successfully" });
};

export const verifyOTP = async (req, res) => {
  const { email, otp } = req.body;
  if (otpStore.get(email) === otp) {
    otpStore.delete(email);
    res.status(200).json({ success: true, message: "OTP verified" });
  } else {
    res.status(400).json({ success: false, message: "Invalid or expired OTP" });
  }
};

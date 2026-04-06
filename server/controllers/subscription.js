import Razorpay from "razorpay";
import crypto from "crypto";
import Auth from "../Modals/Auth.js";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

const getPlanLimits = (plan) => {
  switch (plan) {
    case "Bronze": return { watchLimit: 7, amt: 10 };
    case "Silver": return { watchLimit: 10, amt: 50 };
    case "Gold": return { watchLimit: Infinity, amt: 100 };
    default: return { watchLimit: 5, amt: 0 };
  }
};

export const createOrder = async (req, res) => {
  try {
    const instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID || "mock_key_id",
      key_secret: process.env.RAZORPAY_KEY_SECRET || "mock_key_secret",
    });

    const { plan } = req.body;
    const { amt } = getPlanLimits(plan);

    const options = {
      amount: amt * 100, // in paise
      currency: "INR",
      receipt: crypto.randomBytes(10).toString("hex"),
    };

    instance.orders.create(options, (error, order) => {
      if (error) {
        console.log("Razorpay Order Error", error);
        return res.status(500).json({ message: "Something went wrong" });
      }
      res.status(200).json({ data: order });
    });
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error!" });
    console.log(error);
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan, userId } = req.body;
    let expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "mock_key_secret")
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (razorpay_signature === expectedSign || !process.env.RAZORPAY_KEY_SECRET) {
      const user = await Auth.findById(userId);
      if (user) {
        user.plan = plan;
        await user.save();
        
        sendInvoiceEmail(user.email, plan, getPlanLimits(plan).amt);

        return res.status(200).json({ message: "Payment verified successfully", plan });
      }
      return res.status(404).json({ message: "User not found!" });
    } else {
      return res.status(400).json({ message: "Invalid signature sent!" });
    }
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error!" });
    console.log(error);
  }
};

const sendInvoiceEmail = async (email, plan, amount) => {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: `Invoice for YouTube Clone Premium - ${plan}`,
      text: `Hello,\n\nThank you for purchasing the ${plan} plan for ₹${amount}. Your video limit is now updated according to this plan.\n\nEnjoy watching!\nYouTube Clone Team`,
    };

    if(process.env.EMAIL_USER) {
        await transporter.sendMail(mailOptions);
        console.log("Email sent successfully");
    } else {
        console.log("Email not sent: Add EMAIL_USER and EMAIL_PASS to .env", mailOptions);
    }
  } catch (error) {
    console.log("Email send error", error);
  }
};

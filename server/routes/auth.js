import express from "express";
import { login, updateprofile, sendOTP, verifyOTP } from "../controllers/auth.js";
const routes = express.Router();

routes.post("/login", login);
routes.post("/send-otp", sendOTP);
routes.post("/verify-otp", verifyOTP);
routes.patch("/update/:id", updateprofile);
export default routes;

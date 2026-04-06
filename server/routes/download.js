import express from "express";
import { checkDownloadLimit } from "../controllers/download.js";

const router = express.Router();

router.post("/check", checkDownloadLimit);

export default router;

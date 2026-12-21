import express from "express";
import { getRecommendations } from "../controller/recommendation.controller.js";
import { authenticateJWT } from "../middleware/auth.js";

const router = express.Router();

router.get("/:userId", authenticateJWT, getRecommendations);

export default router;

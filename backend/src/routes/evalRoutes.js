
import express from "express";
import { createEvalToken } from "../controllers/evalController.js";

const router = express.Router();

router.post("/token", createEvalToken);

export default router;

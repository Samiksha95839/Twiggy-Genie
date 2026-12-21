
import express from "express";

import {
    previewOrder,
    placeOrder,
    trackOrder,
    cancelOrder
} from "../controllers/orderController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Preview order
router.post("/preview", authMiddleware, previewOrder);

// Place order after confirmation
router.post("/place", authMiddleware, placeOrder);

// Track order
router.get("/track/:orderId", authMiddleware, trackOrder);

// Cancel order
router.post("/cancel/:orderId", authMiddleware, cancelOrder);

export default router;

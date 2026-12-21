
import express from "express";

import {
    addToCart,
    viewCart
} from "../controllers/cartController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Add item to cart
router.post("/add", authMiddleware, addToCart);

// View logged-in user's cart
router.get("/", authMiddleware, viewCart);

export default router;

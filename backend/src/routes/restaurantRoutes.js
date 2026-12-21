
import express from "express";

import {
    searchRestaurants,
    getRestaurantMenu
} from "../controllers/restaurantController.js";

const router = express.Router();

// Search restaurants
router.get("/search", searchRestaurants);

// Get restaurant menu
router.get("/:restaurantId/menu", getRestaurantMenu);

export default router;

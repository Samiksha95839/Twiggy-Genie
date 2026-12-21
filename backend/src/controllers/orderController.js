
import crypto from "crypto";
import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";
import Dish from "../models/Dish.js";
const normalizeAllergen = (value) => {
    const allergen = value.toLowerCase().trim();

    const aliases = {
        peanuts: "peanut",
        tree_nuts: "tree_nut"
    };

    return aliases[allergen] || allergen;
};

// PREVIEW ORDER
export const previewOrder = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user_id: req.user._id
        }).lean();

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty."
            });
        }

        // RECHECK DIET AND ALLERGENS BEFORE ORDER PREVIEW
        for (const item of cart.items) {
            const dish = await Dish.findOne({
                id: item.dish_id
            }).lean();

            if (!dish) {
                return res.status(400).json({
                    success: false,
                    message: `Dish ${item.dish_id} is no longer available.`
                });
            }

            const diet = req.user.diet;
            const vegType = (dish.veg_type || "").toLowerCase();

            if (
                (diet === "veg" || diet === "vegan") &&
                vegType !== "veg"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Your cart contains a dish that does not match your diet."
                });
            }

            if (diet === "jain" && dish.jain_friendly !== true) {
                return res.status(400).json({
                    success: false,
                    message: "Your cart contains a dish that is not Jain-friendly."
                });
            }

            const userAllergens = (req.user.allergens || [])
                .map(normalizeAllergen);

            const dishAllergens = (dish.allergens || [])
                .map(normalizeAllergen);

            if (userAllergens.some(a => dishAllergens.includes(a))) {
                return res.status(400).json({
                    success: false,
                    message: "Your cart contains a dish with your listed allergens."
                });
            }
        }


        // RECHECK DIET AND ALLERGENS BEFORE ORDER PREVIEW
        for (const item of cart.items) {
            const dish = await Dish.findOne({ id: item.dish_id }).lean();

            if (!dish) {
                return res.status(400).json({
                    success: false,
                    message: `Dish ${item.dish_id} is no longer available.`
                });
            }

            const diet = req.user.diet;
            const vegType = (dish.veg_type || "").toLowerCase();

            if (
                (diet === "veg" || diet === "vegan") &&
                vegType !== "veg"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Your cart contains a dish that does not match your diet."
                });
            }

            if (diet === "jain" && dish.jain_friendly !== true) {
                return res.status(400).json({
                    success: false,
                    message: "Your cart contains a dish that is not Jain-friendly."
                });
            }

            const userAllergens = (req.user.allergens || [])
                .map(a => a.toLowerCase().trim());

            const dishAllergens = (dish.allergens || [])
                .map(a => a.toLowerCase().trim());

            if (userAllergens.some(a => dishAllergens.includes(a))) {
                return res.status(400).json({
                    success: false,
                    message: "Your cart contains a dish with your listed allergens."
                });
            }
        }


        const restaurant = await Restaurant.findOne({
            id: cart.restaurant_id
        }).lean();

        if (!restaurant || !restaurant.is_open) {
            return res.status(400).json({
                success: false,
                message: "Restaurant is unavailable or closed."
            });
        }

        const totalAmount = cart.items.reduce(
            (total, item) => total + item.price * item.quantity,
            0
        );

        const confirmationId = crypto.randomUUID();

        // Store preview confirmation temporarily in the database.
        await Order.findOneAndUpdate(
            {
                user_id: req.user._id,
                status: "PENDING_CONFIRMATION"
            },
            {
                $set: {
                    restaurant_id: restaurant.id,
                    restaurant_name: restaurant.name,
                    items: cart.items,
                    total_amount: totalAmount,
                    delivery_address: req.user.address || "",
                    confirmation_id: confirmationId
                }
            },
            { upsert: true, new: true }
        );

        return res.status(200).json({
            success: true,
            message: "Order preview created. Explicit confirmation is required.",
            confirmation_id: confirmationId,
            restaurant: restaurant.name,
            items: cart.items,
            total_amount: totalAmount,
            requires_confirmation: true
        });

    } catch (error) {
        console.error("Preview Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to preview order."
        });
    }
};

// PLACE ORDER
export const placeOrder = async (req, res) => {
    try {
        const { confirmation_id, confirm } = req.body;

        if (confirm !== true || !confirmation_id) {
            return res.status(400).json({
                success: false,
                message: "Explicit confirmation ID is required."
            });
        }

        const pendingOrder = await Order.findOne({
            user_id: req.user._id,
            confirmation_id,
            status: "PENDING_CONFIRMATION"
        });

        if (!pendingOrder) {
            return res.status(400).json({
                success: false,
                message: "Invalid, expired, or already used confirmation ID."
            });
        }

        const restaurant = await Restaurant.findOne({
            id: pendingOrder.restaurant_id
        }).lean();

        if (!restaurant || !restaurant.is_open) {
            return res.status(400).json({
                success: false,
                message: "Restaurant is closed or unavailable."
            });
        }

        if (pendingOrder.total_amount > 2000) {
            if (req.body.additional_confirmation !== true) {
                return res.status(400).json({
                    success: false,
                    message: "Orders above ₹2000 require additional confirmation."
                });
            }
        }

        pendingOrder.status = "PLACED";
        pendingOrder.confirmation_id = null;

        await pendingOrder.save();

        await Cart.findOneAndUpdate(
            { user_id: req.user._id },
            { $set: { items: [], restaurant_id: null } }
        );

        return res.status(201).json({
            success: true,
            message: "Order placed successfully!",
            order: pendingOrder
        });

    } catch (error) {
        console.error("Place Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to place order."
        });
    }
};

// TRACK ORDER
export const trackOrder = async (req, res) => {
    try {
        const order = await Order.findOne({
            _id: req.params.orderId,
            user_id: req.user._id
        }).lean();

        if (!order || order.status === "PENDING_CONFIRMATION") {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        return res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        console.error("Track Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to track order."
        });
    }
};

// CANCEL ORDER
export const cancelOrder = async (req, res) => {
    try {
        const order = await Order.findOne({
            _id: req.params.orderId,
            user_id: req.user._id
        });

        if (!order || order.status === "PENDING_CONFIRMATION") {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        if (["OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].includes(order.status)) {
            return res.status(400).json({
                success: false,
                message: "This order can no longer be cancelled."
            });
        }

        order.status = "CANCELLED";
        await order.save();

        return res.status(200).json({
            success: true,
            message: "Order cancelled successfully!",
            order
        });

    } catch (error) {
        console.error("Cancel Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to cancel order."
        });
    }
};


import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
    {
        dish_id: String,
        name: String,
        price: Number,
        quantity: Number
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        user_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        restaurant_id: {
            type: String,
            required: true
        },

        restaurant_name: String,

        items: {
            type: [orderItemSchema],
            required: true
        },

        total_amount: {
            type: Number,
            required: true
        },

        delivery_address: String,

        status: {
            type: String,
            enum: [
                "PENDING_CONFIRMATION",
                "PLACED",
                "ACCEPTED",
                "PREPARING",
                "OUT_FOR_DELIVERY",
                "DELIVERED",
                "CANCELLED"
            ],
            default: "PLACED"
        },

        confirmation_id: {
            type: String,
            default: null
        },

        confirmation_expires_at: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;

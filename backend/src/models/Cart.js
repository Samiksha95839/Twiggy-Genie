
import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
    {
        dish_id: {
            type: String,
            required: true
        },
        restaurant_id: {
            type: String,
            required: true
        },
        name: {
            type: String,
            required: true
        },
        price: {
            type: Number,
            required: true
        },
        quantity: {
            type: Number,
            default: 1,
            min: 1
        }
    },
    { _id: false }
);

const cartSchema = new mongoose.Schema(
    {
        user_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },
        items: {
            type: [cartItemSchema],
            default: []
        },
        restaurant_id: {
            type: String,
            default: null
        }
    },
    { timestamps: true }
);

const Cart = mongoose.model("Cart", cartSchema);

export default Cart;

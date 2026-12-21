
import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true,
            unique: true
        },
        name: {
            type: String,
            required: true
        },
        city: String,
        cuisine: String,
        description: String,
        lat: Number,
        lng: Number,
        rating: Number,
        open_hours: String,
        is_open: Boolean,
        price_band: Number
    },
    { timestamps: true }
);

const Restaurant = mongoose.model("Restaurant", restaurantSchema);

export default Restaurant;


import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: true,
            select: false
        },
        city: {
            type: String,
            required: true,
            trim: true
        },
        address: {
            type: String,
            default: ""
        },
        diet: {
            type: String,
            enum: ["veg", "nonveg", "vegan", "jain", "eggetarian", "no_preference"],
            default: "no_preference"
        },
        allergens: {
            type: [String],
            default: []
        },
        budget: {
            type: Number,
            default: 500,
            min: 0
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model("User", userSchema);

export default User;

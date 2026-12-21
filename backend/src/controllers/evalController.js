
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const createEvalToken = async (req, res) => {
    try {
        const {
            name = "Evaluation User",
            email,
            password,
            city,
            diet = "no_preference",
            allergens = [],
            budget = 500,
            address = ""
        } = req.body;

        if (!email || !city) {
            return res.status(400).json({
                success: false,
                message: "Email and city are required."
            });
        }

        if (!Array.isArray(allergens) ||
            !Number.isFinite(budget) || budget < 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid allergens or budget."
            });
        }

        const allowedDiets = [
            "veg", "nonveg", "vegan", "jain", "no_preference"
        ];

        if (!allowedDiets.includes(diet)) {
            return res.status(400).json({
                success: false,
                message: "Invalid diet preference."
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already exists. Use a fresh email."
            });
        }

        const temporaryPassword =
            password || `${jwt.sign({ email }, process.env.JWT_SECRET).slice(0, 20)}Aa1!`;

        const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            city,
            address,
            diet,
            allergens,
            budget
        });

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(201).json({
            success: true,
            message: "Evaluation user created successfully.",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                city: user.city,
                diet: user.diet,
                allergens: user.allergens,
                budget: user.budget
            }
        });

    } catch (error) {
        console.error("Eval Token Error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to create evaluation token."
        });
    }
};


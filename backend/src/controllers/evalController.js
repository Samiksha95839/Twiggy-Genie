
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const createEvalToken = async (req, res) => {
    try {
        const {
            diet = "veg",
            allergens = [],
            city,
            budget = 500
        } = req.body;

        // Validate challenge input
        if (!city || typeof city !== "string" || !city.trim()) {
            return res.status(400).json({
                message: "City is required."
            });
        }

        const allowedDiets = [
            "veg",
            "jain",
            "eggetarian",
            "nonveg"
        ];

        if (!allowedDiets.includes(diet)) {
            return res.status(400).json({
                message: "Invalid diet preference."
            });
        }

        if (
            !Array.isArray(allergens) ||
            !allergens.every(item => typeof item === "string") ||
            !Number.isFinite(budget) ||
            budget < 0
        ) {
            return res.status(400).json({
                message: "Invalid allergens or budget."
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured.");
        }

        // Generate a unique email for every evaluation user
        const email = `eval_${Date.now()}_${Math.random()
            .toString(36)
            .slice(2, 8)}@twiggy.local`;

        const temporaryPassword =
            `${jwt.sign({ email }, process.env.JWT_SECRET).slice(0, 20)}Aa1!`;

        const hashedPassword = await bcrypt.hash(
            temporaryPassword,
            10
        );

        const user = await User.create({
            name: "Evaluation User",
            email,
            password: hashedPassword,
            city: city.trim(),
            diet,
            allergens,
            budget
        });

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(201).json({ token });

    } catch (error) {
        console.error("Eval Token Error:", error.message);

        return res.status(500).json({
            message: "Unable to create evaluation token."
        });
    }
};

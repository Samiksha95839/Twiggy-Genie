
import User from "../models/User.js";

// GET USER PROFILE
export const getProfile = async (req, res) => {
    try {
        const user = req.user;

        return res.status(200).json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                city: user.city,
                address: user.address,
                diet: user.diet,
                allergens: user.allergens,
                budget: user.budget
            }
        });
    } catch (error) {
        console.error("Get Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch profile."
        });
    }
};

// UPDATE USER PROFILE
export const updateProfile = async (req, res) => {
    try {
        const { name, city, address, diet, allergens, budget } = req.body;

        const allowedDiets = [
            "veg", "nonveg", "vegan", "jain", "no_preference"
        ];

        if (diet !== undefined && !allowedDiets.includes(diet)) {
            return res.status(400).json({
                success: false,
                message: "Invalid diet preference."
            });
        }

        if (
            budget !== undefined &&
            (!Number.isFinite(budget) || budget < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Budget must be a valid non-negative number."
            });
        }

        if (allergens !== undefined && !Array.isArray(allergens)) {
            return res.status(400).json({
                success: false,
                message: "Allergens must be an array."
            });
        }

        const updates = {};

        if (name !== undefined) updates.name = name;
        if (city !== undefined) updates.city = city;
        if (address !== undefined) updates.address = address;
        if (diet !== undefined) updates.diet = diet;
        if (allergens !== undefined) updates.allergens = allergens;
        if (budget !== undefined) updates.budget = budget;

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully!",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                city: user.city,
                address: user.address,
                diet: user.diet,
                allergens: user.allergens,
                budget: user.budget
            }
        });

    } catch (error) {
        console.error("Profile Update Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

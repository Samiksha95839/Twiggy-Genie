
import Restaurant from "../models/Restaurant.js";
import Dish from "../models/Dish.js";

// SEARCH RESTAURANTS
export const searchRestaurants = async (req, res) => {
    try {
        const {
            city,
            cuisine,
            veg,
            minRating,
            maxPrice,
            search
        } = req.query;

        const filter = {};

        if (city) {
            filter.city = new RegExp(`^${city}$`, "i");
        }

        if (cuisine) {
            filter.cuisine = new RegExp(cuisine, "i");
        }

        if (minRating) {
            const rating = Number(minRating);

            if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid minimum rating."
                });
            }

            filter.rating = { $gte: rating };
        }

        if (maxPrice) {
            const price = Number(maxPrice);

            if (!Number.isFinite(price) || price < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid maximum price."
                });
            }

            const restaurantsInBudget = await Dish.distinct(
                "restaurant_id",
                { price: { $lte: price } }
            );

            filter.id = { $in: restaurantsInBudget };
        }

        if (search) {
            filter.name = new RegExp(
                search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                "i"
            );
        }

        let restaurants = await Restaurant.find(filter).lean();

        if (veg === "true") {
            const vegRestaurantIds = await Dish.distinct(
                "restaurant_id",
                { veg_type: "veg" }
            );

            restaurants = restaurants.filter(
                restaurant => vegRestaurantIds.includes(restaurant.id)
            );
        }

        return res.status(200).json({
            success: true,
            count: restaurants.length,
            restaurants
        });

    } catch (error) {
        console.error("Restaurant Search Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to search restaurants."
        });
    }
};

// GET RESTAURANT MENU
export const getRestaurantMenu = async (req, res) => {
    try {
        const { restaurantId } = req.params;

        const restaurant = await Restaurant.findOne({
            id: restaurantId
        }).lean();

        if (!restaurant) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found."
            });
        }

        const dishes = await Dish.find({
            restaurant_id: restaurantId
        }).lean();

        return res.status(200).json({
            success: true,
            restaurant,
            count: dishes.length,
            dishes
        });

    } catch (error) {
        console.error("Restaurant Menu Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch restaurant menu."
        });
    }
};

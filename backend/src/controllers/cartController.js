
import Cart from "../models/Cart.js";
import Dish from "../models/Dish.js";
import Restaurant from "../models/Restaurant.js";
const normalizeAllergen = (value) => {
    const allergen = value.toLowerCase().trim();

    const aliases = {
        peanuts: "peanut",
        tree_nuts: "tree_nut"
    };

    return aliases[allergen] || allergen;
};

// ADD ITEM TO CART
export const addToCart = async (req, res) => {
    try {
        const { dish_id, quantity = 1 } = req.body;

        if (!dish_id || !Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: "Valid dish ID and quantity are required."
            });
        }

        const dish = await Dish.findOne({ id: dish_id }).lean();

        if (!dish) {
            return res.status(404).json({
                success: false,
                message: "Dish not found."
            });
        }

  // DIET PREFERENCE CHECK
  const user = req.user;
  const diet = user.diet;
  const vegType = (dish.veg_type || "").toLowerCase();

  if (diet === "veg" && vegType !== "veg") {
      return res.status(400).json({
          success: false,
          message: "This dish does not match your vegetarian preference."
      });
  }

  if (diet === "vegan" && vegType !== "veg") {
      return res.status(400).json({
          success: false,
          message: "This dish does not match your vegan preference."
      });
  }

  if (diet === "jain" && dish.jain_friendly !== true) {
      return res.status(400).json({
          success: false,
          message: "This dish is not marked as Jain-friendly."
      });
  }

  // ALLERGEN CHECK
  const userAllergens = (user.allergens || [])
      .map(normalizeAllergen);

  const dishAllergens = (dish.allergens || [])
      .map(normalizeAllergen);

  const matchingAllergens = userAllergens.filter(
      allergen => dishAllergens.includes(allergen)
  );

  if (matchingAllergens.length > 0) {
      return res.status(400).json({
          success: false,
          message: "This dish contains allergens from your profile.",
          blocked_allergens: matchingAllergens
      });
  }


        const restaurant = await Restaurant.findOne({
            id: dish.restaurant_id
        }).lean();

        if (!restaurant) {
            return res.status(404).json({
                success: false,
                message: "Restaurant not found."
            });
        }

        if (!restaurant.is_open) {
            return res.status(400).json({
                success: false,
                message: "Restaurant is currently closed."
            });
        }

        const userId = req.user._id;

        let cart = await Cart.findOne({ user_id: userId });

        if (!cart) {
            cart = new Cart({
                user_id: userId,
                restaurant_id: restaurant.id,
                items: []
            });
        }

        if (
            cart.restaurant_id &&
            cart.restaurant_id !== restaurant.id &&
            cart.items.length > 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Your cart already contains items from another restaurant. Clear it first."
            });
        }

        cart.restaurant_id = restaurant.id;

        const existingItem = cart.items.find(
            item => item.dish_id === dish_id
        );

        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.items.push({
                dish_id: dish.id,
                restaurant_id: restaurant.id,
                name: dish.name,
                price: dish.price,
                quantity
            });
        }

        await cart.save();

        return res.status(200).json({
            success: true,
            message: "Item added to cart!",
            cart
        });

    } catch (error) {
        console.error("Add To Cart Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to add item to cart."
        });
    }
};

// VIEW CART
export const viewCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user_id: req.user._id
        }).lean();

        if (!cart) {
            return res.status(200).json({
                success: true,
                items: [],
                total_amount: 0
            });
        }

        const totalAmount = cart.items.reduce(
            (total, item) => total + item.price * item.quantity,
            0
        );

        return res.status(200).json({
            success: true,
            cart,
            total_amount: totalAmount
        });

    } catch (error) {
        console.error("View Cart Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch cart."
        });
    }
};

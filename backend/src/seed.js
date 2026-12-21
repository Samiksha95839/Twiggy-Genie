
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataFolder = path.resolve(__dirname, "../../data");

const readJSON = (filename) => {
    const filePath = path.join(dataFolder, filename);
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
};

const getRecords = (data, key) => {
    if (Array.isArray(data)) return data;

    if (Array.isArray(data[key])) return data[key];

    if (Array.isArray(data.data)) return data.data;

    throw new Error(`Invalid ${key}.json format`);
};

const seedDatabase = async () => {
    try {
        await connectDB();

        const restaurantsData = readJSON("restaurants.json");
        const dishesData = readJSON("dishes.json");

        const restaurants = getRecords(restaurantsData, "restaurants");
        const dishes = getRecords(dishesData, "dishes");

        const db = mongoose.connection.db;

        const restaurantCollection = db.collection("restaurants");
        const dishCollection = db.collection("dishes");

        if (restaurants.length !== 120 || dishes.length !== 3000) {
            throw new Error(
                `Unexpected dataset size: ${restaurants.length} restaurants, ${dishes.length} dishes`
            );
        }

        await restaurantCollection.createIndex(
            { id: 1 },
            { unique: true }
        );

        await dishCollection.createIndex(
            { id: 1 },
            { unique: true }
        );

        await restaurantCollection.bulkWrite(
            restaurants.map((restaurant) => ({
                updateOne: {
                    filter: { id: restaurant.id },
                    update: { $set: restaurant },
                    upsert: true
                }
            }))
        );

        await dishCollection.bulkWrite(
            dishes.map((dish) => ({
                updateOne: {
                    filter: { id: dish.id },
                    update: {
                        $set: {
                            ...dish,
                            allergens: Array.isArray(dish.allergens)
                                ? dish.allergens
                                : typeof dish.allergens === "string"
                                    ? dish.allergens.split(";").filter(Boolean)
                                    : []
                        }
                    },
                    upsert: true
                }
            }))
        );

        console.log("Dataset imported successfully!");
        console.log(`Restaurants: ${restaurants.length}`);
        console.log(`Dishes: ${dishes.length}`);

    } catch (error) {
        console.error("Dataset import failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedDatabase();

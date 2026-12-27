import Order from "../models/Order.js";

const transitions = {
    PLACED: "ACCEPTED",
    ACCEPTED: "PREPARING",
    PREPARING: "OUT_FOR_DELIVERY",
    OUT_FOR_DELIVERY: "DELIVERED"
};

const STEP_DELAY_MS = 15 * 1000;
const CHECK_INTERVAL_MS = 5 * 1000;

export function startOrderSimulator() {
    console.log("Order lifecycle simulator started.");

    setInterval(async () => {
        try {
            const cutoff = new Date(Date.now() - STEP_DELAY_MS);
            const eligibleOrders = await Order.find({
                status: { $in: Object.keys(transitions) },
                updatedAt: { $lte: cutoff }
            }).select("_id status");

            for (const order of eligibleOrders) {
                const nextStatus = transitions[order.status];
                if (!nextStatus) continue;

                await Order.updateOne(
                    { _id: order._id, status: order.status, updatedAt: { $lte: cutoff } },
                    { $set: { status: nextStatus, updatedAt: new Date() } }
                );
            }
        } catch (error) {
            console.error("Order simulator error:", error.message);
        }
    }, CHECK_INTERVAL_MS);
}

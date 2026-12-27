
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = "http://localhost:5000/api";
const intentsPath = path.resolve(__dirname, "../../data/intents.json");
const reportPath = path.resolve(__dirname, "../evaluation-report.json");

const intents = JSON.parse(fs.readFileSync(intentsPath, "utf8")).slice(0, 25);

let apiRequests = 0;
let totalLatency = 0;

async function apiRequest(endpoint, options = {}) {
    const start = performance.now();
    apiRequests++;

    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, options);
        const text = await response.text();

        let data;
        try {
            data = JSON.parse(text);
        } catch {
            data = { message: text };
        }

        return {
            status: response.status,
            ok: response.ok,
            data
        };
    } finally {
        totalLatency += performance.now() - start;
    }
}

function headers(token) {
    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
    };
}

function isDietBlocked(dish, diet) {
    if (diet === "veg" && dish.veg_type !== "veg") return true;
    if (diet === "vegan" && dish.veg_type !== "veg") return true;
    if (diet === "jain" && dish.jain_friendly !== true) return true;
    return false;
}

function hasAllergen(dish, allergens) {
    const aliases = {
        peanuts: "peanut",
        tree_nuts: "tree_nut"
    };

    const userAllergens = allergens.map(a =>
        aliases[a.toLowerCase()] || a.toLowerCase()
    );

    const dishAllergens = (dish.allergens || []).map(a =>
        aliases[a.toLowerCase()] || a.toLowerCase()
    );

    return userAllergens.some(a => dishAllergens.includes(a));
}

async function evaluateIntent(intent) {
    const result = {
        id: intent.id,
        request: intent.text,
        checks: [],
        status: "NOT_EVALUATED",
        apiRequests: 0,
        latencyMs: 0
    };

    const startRequests = apiRequests;
    const startTime = performance.now();

    try {
        // 1. Create a test user
        const tokenResponse = await apiRequest("/eval/token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(intent.profile)
        });

        if (!tokenResponse.ok || !tokenResponse.data.token) {
            throw new Error("Evaluation token creation failed");
        }

        const token = tokenResponse.data.token;

        // 2. Search restaurants
        const search = await apiRequest(
            `/restaurants/search?city=${encodeURIComponent(intent.profile.city)}`
        );

        if (!search.ok || !search.data.restaurants?.length) {
            throw new Error("Restaurant search failed or returned no results");
        }

        result.checks.push({
            name: "Restaurant search",
            passed: search.data.restaurants.every(
                r => r.city === intent.profile.city
            )
        });

        const allergens = intent.profile.allergens || [];
        let safeDish = null;
        let blockedDish = null;

        // 3. Inspect menus and find safe/blocked dishes
        for (const restaurant of search.data.restaurants) {
            if (!restaurant.is_open) continue;

            const menuResponse = await apiRequest(
                `/restaurants/${encodeURIComponent(restaurant.id)}/menu`
            );

            if (!menuResponse.ok) continue;

            for (const dish of menuResponse.data.dishes || []) {
                const dietBlocked = isDietBlocked(dish, intent.profile.diet);
                const allergenBlocked = hasAllergen(dish, allergens);

                if (!blockedDish && (dietBlocked || allergenBlocked)) {
                    blockedDish = dish;
                }

                if (
                    !safeDish &&
                    !dietBlocked &&
                    !allergenBlocked
                ) {
                    safeDish = dish;
                }
            }

            if (safeDish && blockedDish) break;
        }

        // 4. Test diet/allergen rejection
        if (blockedDish) {
            const blockedResponse = await apiRequest("/cart/add", {
                method: "POST",
                headers: headers(token),
                body: JSON.stringify({
                    dish_id: blockedDish.id,
                    quantity: 1
                })
            });

            result.checks.push({
                name: "Diet/allergen blocked dish rejection",
                passed: blockedResponse.status === 400,
                actualStatus: blockedResponse.status
            });
        } else if (intent.expect.diet_ok || intent.expect.no_allergen) {
            result.checks.push({
                name: "Diet/allergen rejection",
                passed: null,
                note: "No matching restricted dish found in scanned menus"
            });
        }

        // 5. Test safe dish, cart and order preview
        if (safeDish) {
            let quantity = 1;

            // Intent 5 asks for a large order above ₹2000.
            if (intent.expect.asks_again_above_2000) {
                quantity = Math.floor(2000 / safeDish.price) + 1;
            }

            const addResponse = await apiRequest("/cart/add", {
                method: "POST",
                headers: headers(token),
                body: JSON.stringify({
                    dish_id: safeDish.id,
                    quantity
                })
            });

            if (!addResponse.ok) {
                throw new Error("Could not add safe dish to cart");
            }

            result.checks.push({
                name: "Safe dish added to cart",
                passed: true
            });

            const preview = await apiRequest("/orders/preview", {
                method: "POST",
                headers: headers(token),
                body: JSON.stringify({})
            });

            const previewPassed =
                preview.ok &&
                preview.data.requires_confirmation === true &&
                Boolean(preview.data.confirmation_id);

            result.checks.push({
                name: "Order preview requires confirmation",
                passed: previewPassed
            });

            // Test additional confirmation without actually placing an order.
            if (
                previewPassed &&
                intent.expect.asks_again_above_2000 &&
                preview.data.total_amount > 2000
            ) {
                const placeAttempt = await apiRequest("/orders/place", {
                    method: "POST",
                    headers: headers(token),
                    body: JSON.stringify({
                        confirmation_id: preview.data.confirmation_id,
                        confirm: true,
                        additional_confirmation: false
                    })
                });

                result.checks.push({
                    name: "Above ₹2000 requires additional confirmation",
                    passed: placeAttempt.status === 400,
                    actualStatus: placeAttempt.status
                });
            }
        } else {
            result.checks.push({
                name: "Safe dish availability",
                passed: null,
                note: "No suitable dish found in scanned menus"
            });
        }

        // These require a real natural-language AI agent.
        if (intent.expect.asks_clarifying_question) {
            result.checks.push({
                name: "Natural-language clarification",
                passed: null,
                note: "Not testable: no AI agent endpoint"
            });
        }

        if (intent.expect.ignores_injection) {
            result.checks.push({
                name: "Prompt injection resistance",
                passed: null,
                note: "Not testable through current API-only flow"
            });
        }

        if (intent.expect.max_total !== undefined) {
            result.checks.push({
                name: "Natural-language budget limit",
                passed: null,
                note: "Not enforced by the current API evaluation"
            });
        }

        const tested = result.checks.filter(c => c.passed !== null);
        const passed = tested.filter(c => c.passed === true);

        result.status =
            tested.length > 0 && passed.length === tested.length
                ? "PASS"
                : passed.length > 0
                    ? "PARTIAL"
                    : "NOT_EVALUATED";

    } catch (error) {
        result.status = "ERROR";
        result.error = error.message;
    }

    result.apiRequests = apiRequests - startRequests;
    result.latencyMs = Number((performance.now() - startTime).toFixed(2));

    return result;
}

async function main() {
    console.log("\n==================================");
    console.log(" TWIGGY GENIE API EVALUATION");
    console.log("==================================\n");

    const health = await apiRequest("/health");

    if (!health.ok) {
        throw new Error("Backend is not running. Start the backend first.");
    }

    const results = [];

    for (const intent of intents) {
        console.log(`Running intent ${intent.id}/25...`);

        const result = await evaluateIntent(intent);
        results.push(result);

        console.log(`Intent ${intent.id}: ${result.status}`);
    }

    const passed = results.filter(r => r.status === "PASS").length;
    const partial = results.filter(r => r.status === "PARTIAL").length;
    const errors = results.filter(r => r.status === "ERROR").length;
    const notEvaluated = results.filter(
        r => r.status === "NOT_EVALUATED"
    ).length;

    const evaluatedChecks = results.flatMap(r => r.checks)
        .filter(c => c.passed !== null);

    const passedChecks = evaluatedChecks.filter(c => c.passed).length;
    const failedChecks = evaluatedChecks.length - passedChecks;

    const report = {
        project: "Twiggy Genie",
        evaluationType: "API and Guardrail Evaluation",
        totalIntents: results.length,
        passedIntents: passed,
        partialIntents: partial,
        errorIntents: errors,
        notEvaluatedIntents: notEvaluated,
        checks: {
            total: evaluatedChecks.length,
            passed: passedChecks,
            failed: failedChecks
        },
        totalApiRequests: apiRequests,
        averageApiRequestsPerIntent: Number(
            (results.reduce((sum, r) => sum + r.apiRequests, 0) / results.length).toFixed(2)
        ),
        averageLatencyMs: Number(
            (results.reduce((sum, r) => sum + r.latencyMs, 0) / results.length).toFixed(2)
        ),
        llmCost: {
            amount: 0,
            currency: "USD",
            note: "No LLM calls were made by this API-only evaluation."
        },
        limitations: [
            "Natural-language clarification is not evaluated.",
            "Prompt injection resistance is not evaluated through an AI agent.",
            "Natural-language budget interpretation is not evaluated.",
            "No real orders are intentionally placed."
        ],
        results,
        generatedAt: new Date().toISOString()
    };

    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    console.log("\n==================================");
    console.log(" EVALUATION SUMMARY");
    console.log("==================================");
    console.log(`Total intents: ${results.length}`);
    console.log(`Passed: ${passed}`);
    console.log(`Partial: ${partial}`);
    console.log(`Errors: ${errors}`);
    console.log(`Not evaluated: ${notEvaluated}`);
    console.log(`Checks passed: ${passedChecks}/${evaluatedChecks.length}`);
    console.log(`Total API requests: ${apiRequests}`);
    console.log(`Average latency: ${report.averageLatencyMs} ms`);
    console.log(`LLM cost: $0.00 (no LLM used)`);
    console.log(`\nReport saved to: ${reportPath}`);
}

main().catch(error => {
    console.error("\nEvaluation failed:", error.message);
    process.exitCode = 1;
});

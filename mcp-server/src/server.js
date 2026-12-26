
import dotenv from "dotenv";
import { McpServer } from "@modelcontextprotocol/server";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { createMcpExpressApp } from "@modelcontextprotocol/express";
import * as z from "zod/v4";
import cors from "cors";

dotenv.config();

const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:5000";
const PORT = process.env.PORT || 5001;
const vercelHosts = [
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
].filter(Boolean);

const allowedHosts = [
    ...vercelHosts,
    "twiggy-genie-bwmp.onrender.com",
    "localhost",
    "127.0.0.1"
];

const app = createMcpExpressApp({
    host: "0.0.0.0",
    allowedHosts,
    allowedOrigins: allowedHosts
});

app.use(cors({
    origin: "*",
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "mcp-session-id",
        "mcp-protocol-version"
    ],
    exposedHeaders: ["mcp-session-id"]
}));

app.options("/mcp", cors());

// Common backend request helper
async function backendRequest(path, authorization, method = "GET", body = undefined) {
    if (!authorization || !authorization.startsWith("Bearer ")) {
        throw new Error("Valid Bearer Token is required.");
    }

    // Validate the user's token
    const authResponse = await fetch(`${BACKEND_URL}/api/user`, {
        method: "GET",
        headers: {
            Authorization: authorization
        }
    });

    if (!authResponse.ok) {
        throw new Error("Authentication failed. Please provide a valid token.");
    }

    const options = {
        method,
        headers: {
            Authorization: authorization,
            "Content-Type": "application/json"
        }
    };

    if (body !== undefined) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(`${BACKEND_URL}${path}`, options);

    let data;

    try {
        data = await response.json();
    } catch {
        data = { message: "Invalid response from backend." };
    }

    return {
        data,
        isError: !response.ok || data?.success === false
    };
}

// Common MCP response helper
function toolResponse(result) {
    return {
        content: [
            {
                type: "text",
                text: JSON.stringify(result.data, null, 2)
            }
        ],
        isError: result.isError
    };
}

app.all("/mcp", async (req, res) => {
    console.log("MCP request received:", req.method);

    try {
        const authorization = req.headers.authorization;
        console.log("Authorization received:", !!authorization);
        console.log("Bearer format valid:", authorization?.startsWith("Bearer "));

        const server = new McpServer({
            name: "twiggy-genie",
            version: "1.0.0"
        });

        // 1. HEALTH CHECK
        server.registerTool(
            "health_check",
            {
                description: "Check whether Twiggy Genie MCP server is running.",
                inputSchema: z.object({})
            },
            async () => ({
                content: [
                    {
                        type: "text",
                        text: "Twiggy Genie MCP Server is running successfully!"
                    }
                ]
            })
        );

        // 2. SEARCH RESTAURANTS
        server.registerTool(
            "search_restaurants",
            {
                description: "Search restaurants by city, cuisine, rating and price.",
                inputSchema: z.object({
                    city: z.string().optional(),
                    cuisine: z.string().optional(),
                    minRating: z.number().optional(),
                    maxPrice: z.number().optional()
                })
            },
            async ({ city, cuisine, minRating, maxPrice }) => {
                try {
                    const params = new URLSearchParams();

                    if (city) params.set("city", city);
                    if (cuisine) params.set("cuisine", cuisine);
                    if (minRating !== undefined) {
                        params.set("minRating", String(minRating));
                    }
                    if (maxPrice !== undefined) {
                        params.set("maxPrice", String(maxPrice));
                    }

                    const result = await backendRequest(
                        `/api/restaurants/search?${params.toString()}`,
                        authorization
                    );

                    return toolResponse(result);
                } catch (error) {
                    return {
                        isError: true,
                        content: [{ type: "text", text: error.message }]
                    };
                }
            }
        );

        // 3. GET MENU
        server.registerTool(
            "get_menu",
            {
                description: "Get menu and dishes for a restaurant.",
                inputSchema: z.object({
                    restaurantId: z.string()
                })
            },
            async ({ restaurantId }) => {
                try {
                    const result = await backendRequest(
                        `/api/restaurants/${encodeURIComponent(restaurantId)}/menu`,
                        authorization
                    );

                    return toolResponse(result);
                } catch (error) {
                    return {
                        isError: true,
                        content: [{ type: "text", text: error.message }]
                    };
                }
            }
        );

        // 4. ADD TO CART
        server.registerTool(
            "add_to_cart",
            {
                description: "Add a dish to the authenticated user's cart.",
                inputSchema: z.object({
                    dishId: z.string(),
                    quantity: z.number().int().min(1).default(1)
                })
            },
            async ({ dishId, quantity }) => {
                try {
                    const result = await backendRequest(
                        "/api/cart/add",
                        authorization,
                        "POST",
                        {
                            dish_id: dishId,
                            quantity
                        }
                    );

                    return toolResponse(result);
                } catch (error) {
                    return {
                        isError: true,
                        content: [{ type: "text", text: error.message }]
                    };
                }
            }
        );

        // 5. VIEW CART
        server.registerTool(
            "view_cart",
            {
                description: "View the authenticated user's shopping cart.",
                inputSchema: z.object({})
            },
            async () => {
                try {
                    const result = await backendRequest(
                        "/api/cart",
                        authorization
                    );

                    return toolResponse(result);
                } catch (error) {
                    return {
                        isError: true,
                        content: [{ type: "text", text: error.message }]
                    };
                }
            }
        );

        // 6. PREVIEW ORDER
        server.registerTool(
            "preview_order",
            {
                description: "Preview the order and obtain confirmation details before placing it.",
                inputSchema: z.object({})
            },
            async () => {
                try {
                    const result = await backendRequest(
                        "/api/orders/preview",
                        authorization,
                        "POST",
                        {}
                    );

                    return toolResponse(result);
                } catch (error) {
                    return {
                        isError: true,
                        content: [{ type: "text", text: error.message }]
                    };
                }
            }
        );

        // 7. PLACE ORDER
        server.registerTool(
            "place_order",
            {
                description: "Place an order only after the user explicitly confirms the preview.",
                inputSchema: z.object({
                    confirm: z.boolean(),
                    confirmationId: z.string(),
                    additionalConfirmation: z.boolean().optional()
                })
            },
            async ({ confirm, confirmationId, additionalConfirmation }) => {
                try {
                    const result = await backendRequest(
                        "/api/orders/place",
                        authorization,
                        "POST",
                        {
                            confirm,
                            confirmation_id: confirmationId,
                            additional_confirmation:
                                additionalConfirmation ?? false
                        }
                    );

                    return toolResponse(result);
                } catch (error) {
                    return {
                        isError: true,
                        content: [{ type: "text", text: error.message }]
                    };
                }
            }
        );

        // 8. TRACK ORDER
        server.registerTool(
            "track_order",
            {
                description: "Track an order belonging to the authenticated user.",
                inputSchema: z.object({
                    orderId: z.string()
                })
            },
            async ({ orderId }) => {
                try {
                    const result = await backendRequest(
                        `/api/orders/track/${encodeURIComponent(orderId)}`,
                        authorization
                    );

                    return toolResponse(result);
                } catch (error) {
                    return {
                        isError: true,
                        content: [{ type: "text", text: error.message }]
                    };
                }
            }
        );

        // 9. CANCEL ORDER
        server.registerTool(
            "cancel_order",
            {
                description: "Cancel an eligible order belonging to the authenticated user.",
                inputSchema: z.object({
                    orderId: z.string()
                })
            },
            async ({ orderId }) => {
                try {
                    const result = await backendRequest(
                        `/api/orders/cancel/${encodeURIComponent(orderId)}`,
                        authorization,
                        "POST",
                        {}
                    );

                    return toolResponse(result);
                } catch (error) {
                    return {
                        isError: true,
                        content: [{ type: "text", text: error.message }]
                    };
                }
            }
        );

        console.log("Registered all 8 required MCP tools (plus health_check).");

        const transport = new NodeStreamableHTTPServerTransport({
            sessionIdGenerator: undefined
        });

        await server.connect(transport);

        await transport.handleRequest(req, res, req.body);

    } catch (error) {
        console.error("MCP Server Error:", error);

        if (!res.headersSent) {
            res.status(500).json({
                success: false,
                message: "MCP server request failed."
            });
        }
    }
});

app.listen(PORT, () => {
    console.log(`Twiggy Genie MCP Server running on port ${PORT}`);
    console.log(`MCP Endpoint: http://localhost:${PORT}/mcp`);
});

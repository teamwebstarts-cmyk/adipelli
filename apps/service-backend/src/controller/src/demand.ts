import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { Models } from "../../models/src";
import { Types } from "mongoose";
import { ICartItem, CartItemStatus } from "@adipeli/shared-types/src/cart";
import { PurchaseStatus } from "@adipeli/shared-types/src/purchase";

const router = express.Router();

const getAggregatedDemand = async (models: Models, pincode?: string, storeId?: string) => {
    const Product = models.product;
    const Cart = models.cart;
    const Purchase = models.purchase;
    const Store = models.store;

    console.log(`[DemandService] Global Aggregation started. Pincode Filter: ${pincode || "None"}, Store Filter: ${storeId || "None"}`);

    let matchStage: any = {};

    if (storeId) {
        console.log(`[DemandService] Filtering by specific Store ID: ${storeId} (Type: ${typeof storeId})`);
        matchStage = { storeId: new Types.ObjectId(storeId) };
        console.log(`[DemandService] Match Stage:`, JSON.stringify(matchStage));
    } else if (pincode) {
        // Handle comma-separated pincodes (for City-level filtering)
        const pincodeList = pincode.split(',').map(p => p.trim()).filter(p => p);

        // Find stores with these pincodes
        const matchingStores = await Store.find({ "location.zip": { $in: pincodeList } }).select("_id");
        const storeIds = matchingStores.map(s => s._id);

        // If no stores found for these pincodes, return empty data immediately
        if (storeIds.length === 0) {
            return {
                topRequestedItems: [],
                allItems: [],
                categoryBreakdown: [],
                storeBreakdown: [],
                totalStores: 0,
                totalCartDemand: 0,
                totalOrderDemand: 0
            };
        }

        matchStage = { storeId: { $in: storeIds } };
    }

    // 1. Aggregate Live Cart Demand (ALL Products)
    const cartAggregation = await Cart.aggregate([
        { $match: matchStage }, // Filter by store first if applicable
        { $unwind: "$items" },
        {
            $match: {
                "items.status": CartItemStatus.PENDING
            }
        },
        {
            $group: {
                _id: "$items.productId",
                totalQty: { $sum: "$items.qty" },
                storeCount: { $addToSet: "$storeId" }
            }
        }
    ]);

    // NEW: Aggregate Demand by Store (ALL Products)
    const storeRawAggregation = await Cart.aggregate([
        { $match: matchStage }, // Filter by store first
        { $unwind: "$items" },
        {
            $match: {
                "items.status": CartItemStatus.PENDING
            }
        },
        {
            $group: {
                _id: "$storeId",
                totalDemand: { $sum: "$items.qty" },
                items: { $push: { productId: "$items.productId", qty: "$items.qty" } }
            }
        },
        {
            $lookup: {
                from: "stores",
                localField: "_id",
                foreignField: "_id",
                as: "storeDetails"
            }
        },
        {
            $project: {
                storeName: { $arrayElemAt: ["$storeDetails.name", 0] },
                totalDemand: 1
            }
        }
    ]);

    const storeBreakdown = storeRawAggregation.map(s => ({
        storeName: s.storeName || `Store ${s._id.toString().substring(0, 8)}...`,
        totalDemand: s.totalDemand
    }));

    // 2. Aggregate Confirmed Order Demand (ALL Products)
    const orderAggregation = await Purchase.aggregate([
        { $match: matchStage }, // Filter by store first
        { $unwind: "$items" },
        {
            $match: {
                status: { $in: [PurchaseStatus.CREATED, "confirmed" as any, "processing" as any] }
            }
        },
        {
            $group: {
                _id: "$items.productId",
                totalQty: { $sum: "$items.qty" }
            }
        }
    ]);

    // 3. Collect all unique Product IDs found
    const allProductIds = new Set<string>();
    cartAggregation.forEach(c => allProductIds.add(c._id.toString()));
    orderAggregation.forEach(o => allProductIds.add(o._id.toString()));

    const productIdsArray = Array.from(allProductIds);

    // 4. Fetch Product Details for these IDs
    const productsToCheck = await Product.find({ _id: { $in: productIdsArray } }).select("_id name category");

    console.log(`[DemandService] Found demand for ${productsToCheck.length} unique products.`);

    // 5. Transform and Combine Data
    const productDemandMap = new Map<string, { name: string, category: string, cartQty: number, orderQty: number, storeCount: number }>();

    // Initialize map with fetched product details
    productsToCheck.forEach(p => {
        productDemandMap.set(p._id.toString(), {
            name: p.name,
            category: p.category,
            cartQty: 0,
            orderQty: 0,
            storeCount: 0
        });
    });

    // Fill Cart Data
    let totalCartDemand = 0;
    cartAggregation.forEach(item => {
        const pid = item._id.toString();
        if (productDemandMap.has(pid)) {
            const entry = productDemandMap.get(pid)!;
            entry.cartQty = item.totalQty;
            entry.storeCount = item.storeCount.length;
            productDemandMap.set(pid, entry);
            totalCartDemand += item.totalQty;
        }
    });

    // Fill Order Data
    let totalOrderDemand = 0;
    orderAggregation.forEach(item => {
        const pid = item._id.toString();
        if (productDemandMap.has(pid)) {
            const entry = productDemandMap.get(pid)!;
            entry.orderQty = item.totalQty;
            productDemandMap.set(pid, entry);
            totalOrderDemand += item.totalQty;
        }
    });

    // Top Requested Items (by total demand)
    const allItems = Array.from(productDemandMap.values()).map(p => ({
        ...p,
        totalDemand: p.cartQty + p.orderQty
    }));

    const sortedItems = allItems
        .filter(i => i.totalDemand > 0)
        .sort((a, b) => b.totalDemand - a.totalDemand);

    const topRequestedItems = sortedItems.slice(0, 5);

    // Category Breakdown
    const categoryMap = new Map<string, number>();
    allItems.forEach(item => {
        if (item.totalDemand > 0) {
            const current = categoryMap.get(item.category) || 0;
            categoryMap.set(item.category, current + item.totalDemand);
        }
    });

    const categoryBreakdown = Array.from(categoryMap.entries()).map(([name, value]) => ({ name, value }));

    // Global Store Count (Unique stores in carts)
    const totalStores = storeBreakdown.length;

    return {
        topRequestedItems,
        allItems: sortedItems,
        categoryBreakdown,
        storeBreakdown,
        totalStores,
        totalCartDemand,
        totalOrderDemand
    };
};

const getAnalytics = async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;
    const pincode = req.query.pincode as string;

    const storeId = req.query.storeId as string;

    try {
        const { allItems, ...data } = await getAggregatedDemand(models, pincode, storeId);
        return data;
    } catch (err: any) {
        console.error(err);
        throw new Exception(`Failed to fetch demand analytics: ${err.message}`, Exception.Type.InternalError);
    }
};

const getAllDemandItems = async (req: Request) => {
    const models = (req as any).models;
    const pincode = req.query.pincode as string;
    const storeId = req.query.storeId as string;
    try {
        const { allItems } = await getAggregatedDemand(models, pincode, storeId);
        return { items: allItems };
    } catch (err: any) {
        console.error(err);
        throw new Exception(`Failed to fetch demand items: ${err.message}`, Exception.Type.InternalError);
    }
};

router.get("/analytics", json(getAnalytics));
router.get("/items", json(getAllDemandItems));

export { router };

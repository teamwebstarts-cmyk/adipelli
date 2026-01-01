import { Models } from "../../models/src";
import { Types } from "mongoose";
import { ICartItem, CartItemStatus } from "@adipeli/shared-types/src/cart";
import { PurchaseStatus } from "@adipeli/shared-types/src/purchase";

export const getAggregatedDemand = async (models: Models, userId: string) => {
    const Product = models.product;
    const Cart = models.cart;
    const Purchase = models.purchase;

    // 1. Identify Products owned by this user (Warehouse Owner)
    const myProducts = await Product.find({ "meta.createdBy": userId }).select("_id name category");
    const myProductIds = myProducts.map((p) => p._id);

    // Debug logging
    console.log(`[DemandService] Aggregating for user: ${userId}`);
    console.log(`[DemandService] Found ${myProducts.length} products owned by user.`);

    if (myProductIds.length === 0) {
        return {
            topRequestedItems: [],
            categoryBreakdown: [],
            storeBreakdown: [],
            totalStores: 0,
            totalCartDemand: 0,
            totalOrderDemand: 0
        };
    }

    // 2. Aggregate Live Cart Demand
    // Find all carts that contain any of my products and are in active/pending status
    const cartAggregation = await Cart.aggregate([
        { $unwind: "$items" },
        {
            $match: {
                "items.productId": { $in: myProductIds },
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

    // NEW: Aggregate Demand by Store
    const storeRawAggregation = await Cart.aggregate([
        { $unwind: "$items" },
        {
            $match: {
                "items.productId": { $in: myProductIds },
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
        // Simple lookup if Store model is available as 'stores' collection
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
                storeName: { $arrayElemAt: ["$storeDetails.storeName", 0] }, // Adjusted to match Store schema if possible, or fallback
                totalDemand: 1
            }
        }
    ]);

    // Fallback for store name if lookup failed or used different field (e.g. 'name')
    // We can't easily dynamic check schema here, so we assume standard naming or ObjectId
    const storeBreakdown = storeRawAggregation.map(s => ({
        storeName: s.storeName || `Store ${s._id.toString().substring(0, 8)}...`,
        totalDemand: s.totalDemand
    }));

    // 3. Aggregate Confirmed Order Demand (Pending Fulfillment)
    const orderAggregation = await Purchase.aggregate([
        { $unwind: "$items" },
        {
            $match: {
                "items.productId": { $in: myProductIds },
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

    console.log(`[DemandService] Cart Aggregation items: ${cartAggregation.length}`);
    console.log(`[DemandService] Order Aggregation items: ${orderAggregation.length}`);

    // 4. Transform and Combine Data
    const productDemandMap = new Map<string, { name: string, category: string, cartQty: number, orderQty: number, storeCount: number }>();

    // Initialize map with product details
    myProducts.forEach(p => {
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

    const topRequestedItems = allItems
        .filter(i => i.totalDemand > 0)
        .sort((a, b) => b.totalDemand - a.totalDemand)
        .slice(0, 5);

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
        categoryBreakdown,
        storeBreakdown, // Return the new split
        totalStores,
        totalCartDemand,
        totalOrderDemand
    };
};

import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IProduct } from "@adipeli/shared-types/src/product";
import { StoreStatus } from "@adipeli/shared-types/src/store";
import { UserRole } from "@adipeli/shared-types/src/user";
import { PurchaseStatus } from "@adipeli/shared-types/src/purchase";
import { bucket, bucketName } from "../../config/storage";
import { sendProductPendingApprovalNotification, sendProductApprovedNotification } from "./helper/pushNotification";
import { attachProductToStoreInventory } from "./inventory";

const router = express.Router();

// Helper to sign a single URL
const signDocumentUrl = async (url: string | undefined): Promise<string | undefined> => {
  if (!url) return undefined;

  // Check if it's a GCS URL
  if (typeof url !== 'string' || !url.includes('storage.googleapis.com')) return url;

  try {
    // Extract filename from URL (strip query string and hash from signed or public URLs)
    const parts = url.split(`${bucketName}/`);
    if (parts.length < 2) return url;

    const filename = parts[1].split('?')[0].split('#')[0];

    // Generate Signed URL
    const [signedUrl] = await bucket.file(filename).getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + 60 * 60 * 1000, // 1 hour
    });

    return signedUrl;
  } catch (error) {
    console.error("Error signing URL:", error);
    return url; // Fallback to original
  }
};

// Helper to sign all images in a product
const signProductImages = async (product: any) => {
  if (!product) return product;

  // Handle Mongoose document -> Object conversion if needed
  const p = product.toObject ? product.toObject() : product;

  if (p.images && Array.isArray(p.images) && p.images.length > 0) {
    p.images = await Promise.all(p.images.map((img: string) => signDocumentUrl(img)));
  }
  return p;
};

const parseBooleanQuery = (value: unknown): boolean | undefined => {
  if (value === undefined || value === null) return undefined;
  if (Array.isArray(value)) return parseBooleanQuery(value[0]);
  if (typeof value === "boolean") return value;
  if (typeof value !== "string") return undefined;

  const normalized = value.trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  return undefined;
};

const assertCanSubmitPendingInventory = async (
  req: Request,
  pendingInventory: { storeId: string; quantity: number; thresholdLow?: number },
  user: { _id: any }
) => {
  const Store = (req as any).models.store;
  const store = await Store.findById(pendingInventory.storeId).lean();
  if (!store) {
    throw new Exception("Store not found", Exception.Type.NotFound);
  }
  const uid = String(user._id);
  const ownerOk = String((store as any).ownerId) === uid;
  const managers = (store as any).storeManagers as any[] | undefined;
  const managerOk = Array.isArray(managers) && managers.some((m) => String(m) === uid);
  if (!ownerOk && !managerOk) {
    throw new Exception("You cannot attach inventory to this store", Exception.Type.AuthFailed);
  }
  if (pendingInventory.quantity === undefined || pendingInventory.quantity < 0) {
    throw new Exception("Valid quantity is required for inventory", Exception.Type.InvalidParam);
  }
};

const add = async (req: Request) => {
  const {
    productId,
    name,
    description,
    ingredients,
    category,
    brand,
    price,
    currency,
    sku,
    upc,
    barcode,
    dimensions,
    weight,
    sizeOrVariant,
    tags,
    images,
    seo,
    isCoreCatalog,
    createdBy,
    pendingInventory,
  } = req.body;
  const Product = (req as any).models.product;
  const PendingProduct = (req as any).models.pendingProduct;

  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  if (!name) {
    throw new Exception("Product name is required", Exception.Type.InvalidParam);
  }

  if (!upc || (typeof upc === "string" && !upc.trim())) {
    throw new Exception("UPC is required", Exception.Type.InvalidParam);
  }

  if (price !== undefined && price < 0) {
    throw new Exception("Valid price is required", Exception.Type.InvalidParam);
  }

  const user = (req as any).user;
  const isAdmin = user && user.role === UserRole.ADMIN;
  const creatorId = createdBy || user?._id;

  try {
    const existingProduct = await Product.findOne({ productId });
    const existingPending = await PendingProduct.findOne({ productId });
    if (existingProduct || existingPending) {
      throw new Exception("Product with this ID already exists", Exception.Type.InvalidParam);
    }

    if (isAdmin) {
      const newProduct: Partial<IProduct> = {
        productId,
        name,
        description,
        ingredients,
        category,
        brand,
        price,
        currency: currency || "INR",
        sku,
        upc: (upc && typeof upc === "string") ? upc.trim() : upc,
        barcode,
        dimensions: dimensions || {},
        weight,
        sizeOrVariant: sizeOrVariant || [],
        tags: tags || [],
        images: images || [],
        seo: seo || {},
        isCoreCatalog: isCoreCatalog || false,
        isVerified: true,
        tag: "new",
        meta: {
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: creatorId || undefined,
        },
      };
      const savedProduct = await new Product(newProduct).save();
      return await signProductImages(savedProduct);
    }

    if (pendingInventory?.storeId) {
      await assertCanSubmitPendingInventory(req, pendingInventory, user);
    }

    const pendingDoc: Record<string, unknown> = {
      productId,
      name,
      description,
      ingredients,
      category,
      brand,
      price,
      currency: currency || "INR",
      sku,
      upc: (upc && typeof upc === "string") ? upc.trim() : upc,
      barcode,
      dimensions: dimensions || {},
      weight,
      sizeOrVariant: sizeOrVariant || [],
      tags: tags || [],
      images: images || [],
      seo: seo || {},
      isCoreCatalog: isCoreCatalog || false,
      tag: "old",
      meta: {
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: creatorId || undefined,
      },
    };
    if (pendingInventory?.storeId) {
      pendingDoc.pendingInventory = {
        storeId: pendingInventory.storeId,
        quantity: pendingInventory.quantity,
        thresholdLow: pendingInventory.thresholdLow !== undefined ? pendingInventory.thresholdLow : 0,
      };
    }

    const savedPending = await new PendingProduct(pendingDoc).save();

    if (creatorId) {
      const User = (req as any).models.user;
      const Notification = (req as any).models.notification;
      try {
        const creator = await User.findById(creatorId);
        if (creator) {
          await sendProductPendingApprovalNotification(
            Notification,
            creator._id.toString(),
            creator.pushToken,
            savedPending.name
          );
        }
      } catch (notifErr) {
        console.error('[Product Add] Error sending pending approval notification:', notifErr);
      }
    }

    const signed = await signProductImages(savedPending);
    const out = signed.toObject ? signed.toObject() : { ...signed };
    return { ...out, pendingApproval: true, isVerified: false };
  } catch (err: any) {
    if (err instanceof Exception) throw err;
    console.error(err);
    throw new Exception(`Product creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const Product = (req as any).models.product;
  const { productId, name, category, brand, isCoreCatalog, minPrice, maxPrice, search, includeUnverified, tag, limit, skip } = req.query;

  // Check if user can view unverified products (e.g. Inventory quick add for owners/managers)
  const user = (req as any).user;
  const isAdmin = user && user.role === UserRole.ADMIN;
  const canViewUnverified = Boolean(
    isAdmin || (user && (user.role === UserRole.OWNER || user.role === UserRole.STORE_MANAGER))
  );

  // Build filter object
  const filter: any = {};
  if (productId) filter.productId = productId;
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };
  if (category) {
    const categoryStr = String(category).trim();
    const escaped = categoryStr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.category = { $regex: new RegExp(`^${escaped}$`, "i") };
  }
  if (brand) filter.brand = brand;
  if (isCoreCatalog !== undefined) filter.isCoreCatalog = isCoreCatalog === "true";
  if (tag) filter.tag = tag; // Filter by tag (new/old)

  // Price range filter
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = parseFloat(minPrice as string);
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice as string);
  }

  // Search: use $or + regex for name, brand, upc, sku, category
  // Works reliably for UPC/SKU (numeric) and name - $text has issues with barcodes
  if (search) {
    const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { name: { $regex: regex } },
      { brand: { $regex: regex } },
      { upc: { $regex: regex } },
      { sku: { $regex: regex } },
      { category: { $regex: regex } },
      { description: { $regex: regex } },
    ];
  }

  // Filter by verification status
  // Default: non-admin users only see verified products.
  // If includeUnverified is explicitly requested, allow returning unverified products too.
  const includeUnverifiedBool = parseBooleanQuery(includeUnverified);
  const includeUnverifiedRequested = includeUnverifiedBool === true;
  if (includeUnverifiedBool === false) {
    // Explicitly request only verified products
    filter.isVerified = true;
  } else if (!includeUnverifiedRequested) {
    // Default: only show verified products
    filter.isVerified = true;
  } else if (!canViewUnverified) {
    // includeUnverified=true requested but role is not allowed
    filter.isVerified = true;
  }
  // Admins can see all products by default

  // Build query with pagination - use _id as secondary sort for stable pagination (avoids duplicates when createdAt is same/null)
  let query = Product.find(filter).sort({ 'meta.createdAt': -1, '_id': -1 });

  // Apply pagination if provided
  const limitNum = limit ? parseInt(limit as string, 10) : undefined;
  const skipNum = skip ? parseInt(skip as string, 10) : undefined;

  if (skipNum !== undefined && skipNum > 0) {
    query = query.skip(skipNum);
  }

  if (limitNum !== undefined && limitNum > 0) {
    query = query.limit(limitNum);
  }

  const products = await query;

  // Sign images for all products
  const signedProducts = await Promise.all(products.map(async (p: any) => await signProductImages(p)));

  return signedProducts;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Product = (req as any).models.product;
  const product = await Product.findById(id).populate('meta.createdBy', 'name email');

  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  return await signProductImages(product);
};

const update = async (req: Request) => {
  const { id } = req.params;
  const {
    name,
    description,
    ingredients,
    category,
    brand,
    price,
    currency,
    sku,
    upc,
    barcode,
    dimensions,
    weight,
    variants,
    tags,
    tag,
    images,
    seo,
    isCoreCatalog
  } = req.body;
  const Product = (req as any).models.product;

  const product = await Product.findById(id);
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  if (upc !== undefined) {
    if (!upc || (typeof upc === "string" && !upc.trim())) {
      throw new Exception("UPC is required", Exception.Type.InvalidParam);
    }
    product.upc = typeof upc === "string" ? upc.trim() : upc;
  }

  // Update allowed fields
  if (name !== undefined) product.name = name;
  if (description !== undefined) product.description = description;
  if (ingredients !== undefined) product.ingredients = ingredients;
  if (category !== undefined) product.category = category;
  if (brand !== undefined) product.brand = brand;
  if (price !== undefined) product.price = price;
  if (currency !== undefined) product.currency = currency;
  if (sku !== undefined) product.sku = sku;
  if (barcode !== undefined) product.barcode = barcode;
  if (dimensions !== undefined) product.dimensions = { ...product.dimensions, ...dimensions };
  if (weight !== undefined) product.weight = weight;
  if (variants !== undefined) product.variants = variants;
  if (tags !== undefined) product.tags = tags;
  if (tag !== undefined) product.tag = tag;
  if (images !== undefined) product.images = images;
  if (seo !== undefined) product.seo = { ...product.seo, ...seo };
  if (isCoreCatalog !== undefined) product.isCoreCatalog = isCoreCatalog;

  // Update meta timestamp
  if (!product.meta) product.meta = {};
  product.meta.updatedAt = new Date();

  const updatedProduct = await product.save();
  return await signProductImages(updatedProduct);
};

const updatePrice = async (req: Request) => {
  const { id } = req.params;
  const { price, currency } = req.body;
  const Product = (req as any).models.product;

  if (!price || price < 0) {
    throw new Exception("Valid price is required", Exception.Type.InvalidParam);
  }

  const product = await Product.findById(id);
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  product.price = price;
  if (currency) product.currency = currency;

  if (!product.meta) product.meta = {};
  product.meta.updatedAt = new Date();

  await product.save();

  return product;
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Product = (req as any).models.product;
  const PendingProduct = (req as any).models.pendingProduct;

  const pending = await PendingProduct.findByIdAndDelete(id);
  if (pending) {
    return pending;
  }

  const product = await Product.findByIdAndDelete(id);
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  return product;
};

// Admin endpoint to verify a product (pending collection or legacy unverified catalog row)
const verify = async (req: Request) => {
  const { id } = req.params;
  const Product = (req as any).models.product;
  const PendingProduct = (req as any).models.pendingProduct;
  const user = (req as any).user;

  if (!user || user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can verify products", Exception.Type.AuthFailed);
  }

  const pending = await PendingProduct.findById(id);
  if (pending) {
    const dup = await Product.findOne({ productId: pending.productId });
    if (dup) {
      throw new Exception("Product with this ID already exists in catalog", Exception.Type.InvalidParam);
    }

    const plain: any = pending.toObject();
    const inv = plain.pendingInventory;
    delete plain._id;
    delete plain.pendingInventory;
    delete plain.__v;

    const newProduct = new Product({
      ...plain,
      isVerified: true,
      tag: "new",
      meta: {
        ...plain.meta,
        updatedAt: new Date(),
      },
    });
    const savedProduct = await newProduct.save();
    await PendingProduct.findByIdAndDelete(id);

    if (inv?.storeId) {
      try {
        await attachProductToStoreInventory(req, {
          storeId: String(inv.storeId),
          productId: String(savedProduct._id),
          quantity: inv.quantity,
          thresholdLow: inv.thresholdLow !== undefined ? inv.thresholdLow : 0,
        });
      } catch (invErr) {
        console.error("[Product Verify] Failed to attach inventory after approval:", invErr);
      }
    }

    if (savedProduct.meta?.createdBy) {
      const User = (req as any).models.user;
      const Notification = (req as any).models.notification;
      try {
        const creator = await User.findById(savedProduct.meta.createdBy);
        if (creator) {
          await sendProductApprovedNotification(
            Notification,
            creator._id.toString(),
            creator.pushToken,
            savedProduct.name
          );
        }
      } catch (notifErr) {
        console.error('[Product Verify] Error sending approval notification:', notifErr);
      }
    }

    return await signProductImages(savedProduct);
  }

  const product = await Product.findById(id);
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  product.isVerified = true;
  product.tag = "new";
  if (!product.meta) product.meta = {} as any;
  product.meta.updatedAt = new Date();

  const updatedProduct = await product.save();

  if (product.meta?.createdBy) {
    const User = (req as any).models.user;
    const Notification = (req as any).models.notification;
    try {
      const creator = await User.findById(product.meta.createdBy);
      if (creator) {
        await sendProductApprovedNotification(
          Notification,
          creator._id.toString(),
          creator.pushToken,
          product.name
        );
      }
    } catch (notifErr) {
      console.error('[Product Verify] Error sending approval notification:', notifErr);
    }
  }

  return await signProductImages(updatedProduct);
};

const buildPendingSearchFilter = (search?: string) => {
  if (!search || search.length === 0) return {};
  const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return {
    $or: [{ name: regex }, { category: regex }, { brand: regex }],
  };
};

// Pending queue (pendingproducts) + legacy unverified rows in Product. Owners/managers only see their own.
const findPending = async (req: Request) => {
  const Product = (req as any).models.product;
  const PendingProduct = (req as any).models.pendingProduct;
  const user = (req as any).user;
  const search = (req.query.search as string)?.trim();
  const searchFilter = buildPendingSearchFilter(search);

  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER)) {
    throw new Exception("Only admins, owners, and store managers can view pending products", Exception.Type.AuthFailed);
  }

  const sort = { "meta.createdAt": -1 as const, _id: -1 as const };

  if (user.role === UserRole.ADMIN) {
    const [fromPending, legacy] = await Promise.all([
      PendingProduct.find(searchFilter).populate("meta.createdBy", "name email").sort(sort),
      Product.find({ isVerified: false, ...searchFilter }).populate("meta.createdBy", "name email").sort(sort),
    ]);
    const signedA = await Promise.all(fromPending.map(async (p: any) => signProductImages(p)));
    const signedB = await Promise.all(legacy.map(async (p: any) => signProductImages(p)));
    const merged = [...signedA, ...signedB].sort((a: any, b: any) => {
      const ta = new Date(a.meta?.createdAt || 0).getTime();
      const tb = new Date(b.meta?.createdAt || 0).getTime();
      return tb - ta;
    });
    return merged;
  }

  const uid = user._id;
  const ownPending = await PendingProduct.find({
    "meta.createdBy": uid,
    ...searchFilter,
  })
    .populate("meta.createdBy", "name email")
    .sort(sort);

  const ownLegacy = await Product.find({
    isVerified: false,
    "meta.createdBy": uid,
    ...searchFilter,
  })
    .populate("meta.createdBy", "name email")
    .sort(sort);

  const signedA = await Promise.all(ownPending.map(async (p: any) => signProductImages(p)));
  const signedB = await Promise.all(ownLegacy.map(async (p: any) => signProductImages(p)));
  return [...signedA, ...signedB].sort((a: any, b: any) => {
    const ta = new Date(a.meta?.createdAt || 0).getTime();
    const tb = new Date(b.meta?.createdAt || 0).getTime();
    return tb - ta;
  });
};

const bulkUpdateStatus = async (req: Request) => {
  const { ids, status } = req.body;
  const Product = (req as any).models.product;
  const user = (req as any).user;

  // Only admins can update product status
  if (!user || user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can update product status", Exception.Type.AuthFailed);
  }

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    throw new Exception("IDs array is required", Exception.Type.InvalidParam);
  }

  if (!['active', 'inactive', 'archived'].includes(status)) {
    throw new Exception("Valid status is required", Exception.Type.InvalidParam);
  }

  // Update status and isVerified based on status
  // If active, we also verify it. If inactive, we just set status.
  const updates: any = {
    status: status.toUpperCase(), // Store status as uppercase in DB if that's the convention, typically PENDING/ACTIVE/INACTIVE
  };

  if (status === 'active') {
    updates.isVerified = true;
  }

  updates['meta.updatedAt'] = new Date();

  const result = await Product.updateMany(
    { _id: { $in: ids } },
    { $set: updates }
  );

  return { count: result.modifiedCount };
};

const bulkAdd = async (req: Request) => {
  const productsData = req.body;
  const Product = (req as any).models.product;
  const user = (req as any).user;
  const autoVerify = Boolean(user && user.role === UserRole.ADMIN);

  if (!Array.isArray(productsData) || productsData.length === 0) {
    throw new Exception("Request body must be a non-empty array of products", Exception.Type.InvalidParam);
  }

  // Pre-process and basic validation
  const productsToInsert = productsData.map((p: any) => {
    if (!p.name || !p.category || !p.brand) {
      // Should have been caught by frontend, but valid safeguard
      throw new Exception(`Product ${p.name || 'Unknown'} is missing required fields`, Exception.Type.InvalidParam);
    }
    const upcVal = p.upc != null ? String(p.upc).trim() : "";
    if (!upcVal) {
      throw new Exception(`Product ${p.name || 'Unknown'} is missing required UPC`, Exception.Type.InvalidParam);
    }

    // Auto-generate ID if missing
    const productId = p.productId || `PROD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    return {
      ...p,
      productId,
      upc: upcVal,
      currency: p.currency || "INR",
      images: [], // Images are excluded from bulk upload
        isVerified: autoVerify, // Auto-verify only for admins
        tag: autoVerify ? "new" : "old",
      meta: {
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: user ? user._id : undefined
      }
    };
  });

  try {
    const result = await Product.insertMany(productsToInsert);
    return { count: result.length, message: "Bulk upload successful" };
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Bulk creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

// Count products with same filters as find
const count = async (req: Request) => {
  const Product = (req as any).models.product;
  const { productId, name, category, brand, isCoreCatalog, minPrice, maxPrice, search, includeUnverified, tag } = req.query;

  // Check if user can view unverified products
  const user = (req as any).user;
  const isAdmin = user && user.role === UserRole.ADMIN;
  const canViewUnverified = Boolean(
    isAdmin || (user && (user.role === UserRole.OWNER || user.role === UserRole.STORE_MANAGER))
  );

  // Build filter object (same as find)
  const filter: any = {};
  if (productId) filter.productId = productId;
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };
  if (category) {
    const categoryStr = String(category).trim();
    const escaped = categoryStr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.category = { $regex: new RegExp(`^${escaped}$`, "i") };
  }
  if (brand) filter.brand = brand;
  if (isCoreCatalog !== undefined) filter.isCoreCatalog = isCoreCatalog === "true";
  if (tag) filter.tag = tag;

  // Price range filter
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = parseFloat(minPrice as string);
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice as string);
  }

  // Search: same $or + regex as find
  if (search) {
    const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { name: { $regex: regex } },
      { brand: { $regex: regex } },
      { upc: { $regex: regex } },
      { sku: { $regex: regex } },
      { category: { $regex: regex } },
      { description: { $regex: regex } },
    ];
  }

  // Filter by verification status
  const includeUnverifiedBool = parseBooleanQuery(includeUnverified);
  const includeUnverifiedRequested = includeUnverifiedBool === true;
  if (includeUnverifiedBool === false) {
    filter.isVerified = true;
  } else if (!includeUnverifiedRequested) {
    filter.isVerified = true;
  } else if (!canViewUnverified) {
    filter.isVerified = true;
  }

  const totalCount = await Product.countDocuments(filter);
  return { count: totalCount };
};

// Get product counts per category (for Quick Add / filter UI). Verified only unless includeUnverified=true.
const getCategoryCounts = async (req: Request) => {
  const Product = (req as any).models.product;
  const includeUnverified = parseBooleanQuery(req.query.includeUnverified) === true;
  const match: any = includeUnverified ? {} : { isVerified: true };
  const pipeline: any[] = [{ $match: match }];
  pipeline.push(
    { $group: { _id: "$category", count: { $sum: 1 } } },
    { $match: { _id: { $exists: true, $nin: [null, ""] } } },
    { $sort: { _id: 1 } }
  );
  const result = await Product.aggregate(pipeline);
  const counts: Record<string, number> = {};
  result.forEach((row: { _id: string; count: number }) => {
    counts[row._id] = row.count;
  });
  return counts;
};

// Get popular/trending products nearby (based on what users have in their carts in that area)
const getPopularNearby = async (req: Request) => {
  const { lat, lng, radius = 5000, limit = 5 } = req.body;
  const Store = (req as any).models.store;
  const Product = (req as any).models.product;
  const StoreProductConfig = (req as any).models.storeProductConfig;
  const PromoProduct = (req as any).models.promoProduct;

  if (typeof lat !== "number" || typeof lng !== "number") {
    throw new Exception("Latitude and longitude required", Exception.Type.InvalidParam);
  }

  // 1. Find Nearby Active Stores
  const nearbyStores = await Store.find({
    "location.geo": {
      $nearSphere: {
        $geometry: { type: "Point", coordinates: [lng, lat] },
        $maxDistance: Number(radius)
      }
    },
    status: StoreStatus.ACTIVE,
    verified: true
  }).select("_id name").lean();

  if (nearbyStores.length === 0) return [];

  const storeMap = new Map(nearbyStores.map((s: any) => [s._id.toString(), s.name]));
  const storeIds = nearbyStores.map((s: any) => s._id);

  // 2. Fetch all products available in nearby stores
  const storeConfigs = await StoreProductConfig.find({
    storeId: { $in: storeIds }
  }).lean();

  if (storeConfigs.length === 0) return [];

  const availableProductIds = storeConfigs.map((c: any) => c.productId);

  // 3. Fetch Top Promo Products (High Coins)
  const promos = await PromoProduct.find({
    productId: { $in: availableProductIds },
    status: "active"
  }).sort({ coinReward: -1 }).limit(Number(limit)).lean();

  // 4. Fetch Top Deals (High Discounts)
  const deals = storeConfigs.filter((c: any) => c.productPrice && c.dealPrice && c.dealPrice < c.productPrice);
  deals.sort((a: any, b: any) => {
    const savingsA = (a.productPrice - a.dealPrice) / a.productPrice;
    const savingsB = (b.productPrice - b.dealPrice) / b.productPrice;
    return savingsB - savingsA;
  });
  const topDeals = deals.slice(0, Number(limit));

  // 5. Merge Promos and Deals
  const combinedItems: any[] = [];
  const processedProductIds = new Set<string>();

  const getBestConfig = (productIdStr: string) => {
    return storeConfigs.find((c: any) => c.productId.toString() === productIdStr);
  };

  for (const promo of promos) {
    const pidStr = promo.productId.toString();
    if (!processedProductIds.has(pidStr)) {
      const config = getBestConfig(pidStr);
      if (config) {
        combinedItems.push({
          productId: promo.productId,
          storeId: config.storeId,
          storeName: storeMap.get(config.storeId.toString()) || "Nearby store",
          dealPrice: config.dealPrice,
          originalPrice: config.productPrice,
          savingsPercent: config.productPrice && config.dealPrice ? ((config.productPrice - config.dealPrice) / config.productPrice) * 100 : undefined,
          coins: promo.coinReward,
        });
        processedProductIds.add(pidStr);
      }
    }
  }

  for (const deal of topDeals) {
    const pidStr = deal.productId.toString();
    if (!processedProductIds.has(pidStr)) {
      combinedItems.push({
        productId: deal.productId,
        storeId: deal.storeId,
        storeName: storeMap.get(deal.storeId.toString()) || "Nearby store",
        dealPrice: deal.dealPrice,
        originalPrice: deal.productPrice,
        savingsPercent: deal.productPrice && deal.dealPrice ? ((deal.productPrice - deal.dealPrice) / deal.productPrice) * 100 : undefined,
      });
      processedProductIds.add(pidStr);
    }
  }

  // Randomize the combined items
  combinedItems.sort(() => Math.random() - 0.5);
  const finalItems = combinedItems.slice(0, Number(limit));

  if (finalItems.length === 0) return [];

  // 6. Fetch actual product details
  const finalProductIds = finalItems.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: finalProductIds } })
    .select("_id name brand category images image sizeOrVariant sku upc productId")
    .lean();

  // Merge product details with the item info
  const enrichedProducts = finalItems.map((item) => {
    const prod = products.find((p: any) => p._id.toString() === item.productId.toString());
    if (!prod) return null;
    return {
      ...prod,
      storeName: item.storeName,
      storeId: item.storeId,
      dealPrice: item.dealPrice,
      originalPrice: item.originalPrice,
      savingsPercent: item.savingsPercent,
      coins: item.coins
    };
  }).filter(Boolean);

  const signedProducts = await Promise.all(enrichedProducts.map(async (p: any) => await signProductImages(p)));
  return signedProducts;
};

router.post("/", json(add));
router.post("/nearby-popular", json(getPopularNearby));
router.post("/bulk", json(bulkAdd));
router.get("/", json(find));
router.get("/count", json(count)); // Get products count
router.get("/category-counts", json(getCategoryCounts)); // Product count per category (Quick Add)
router.get("/pending", json(findPending)); // Admin only - get unverified products
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/price", json(updatePrice));
router.put("/:id/verify", json(verify)); // Admin only - verify a product
router.patch("/bulk/status", json(bulkUpdateStatus)); // Bulk status update
router.delete("/:id", json(remove));

export { router, add, bulkAdd };


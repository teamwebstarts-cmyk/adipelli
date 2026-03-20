import express, { Request, Response } from "express";
import { Types } from "mongoose";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { ICart, CartItemStatus } from "@adipeli/shared-types/src/cart";
import { bucket, bucketName } from "../../config/storage";

const router = express.Router();

// Helper to sign a single URL
const signDocumentUrl = async (url: string | undefined): Promise<string | undefined> => {
  if (!url) return undefined;

  // Check if it's a GCS URL
  if (typeof url !== 'string' || !url.includes('storage.googleapis.com')) return url;

  try {
    // Extract filename from URL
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

// Helper to sign all images in populated cart items (never throws - returns cart as-is on error)
const signCartProductImages = async (cart: any) => {
  if (!cart) return cart;
  try {
    // Handle Mongoose document -> Object conversion if needed
    const cartObj = cart.toObject ? cart.toObject() : { ...cart };

    if (cartObj.items && Array.isArray(cartObj.items)) {
      for (const item of cartObj.items) {
        // productId is the populated product data
        if (item.productId && item.productId.images && Array.isArray(item.productId.images)) {
          item.productId.images = await Promise.all(
            item.productId.images.map((img: string) => signDocumentUrl(img))
          );
        }
      }
    }
    return cartObj;
  } catch (err) {
    console.error("[Cart] signCartProductImages failed:", err);
    const cartObj = cart.toObject ? cart.toObject() : { ...cart };
    return cartObj;
  }
};

const add = async (req: Request) => {
  const { ownerId, storeId, name, items, metadata } = req.body;
  const Cart = (req as any).models.cart;

  // At least one of ownerId or storeId should be provided
  if (!ownerId && !storeId) {
    throw new Exception("Either owner ID or store ID is required", Exception.Type.InvalidParam);
  }

  try {
    // Find existing cart for this ownerId + storeId combination
    let cart = await Cart.findOne({ ownerId, storeId });
    
    if (!cart) {
      // Create new cart if it doesn't exist
      const newCart: Partial<ICart> = {
        ownerId,
        storeId,
        name: name || 'Shopping Cart',
        items: items || [],
        metadata: metadata || {},
      };
      cart = new Cart(newCart);
    } else {
      // Update existing cart - merge items if provided
      if (items && Array.isArray(items) && items.length > 0) {
        // Merge new items with existing items (avoid duplicates)
        items.forEach((newItem: any) => {
          const existingItemIndex = cart.items.findIndex(
            (item: any) => item.productId.toString() === newItem.productId?.toString()
          );
          if (existingItemIndex !== -1) {
            // Update quantity if item already exists
            cart.items[existingItemIndex].qty += newItem.qty || 1;
            cart.items[existingItemIndex].updatedAt = new Date();
          } else {
            // Add new item
            cart.items.push({
              productId: newItem.productId,
              qty: newItem.qty || 1,
              status: newItem.status || CartItemStatus.PENDING,
              addedAt: new Date(),
              updatedAt: new Date(),
            });
          }
        });
      }
      // Update name and metadata if provided
      if (name !== undefined) cart.name = name;
      if (metadata !== undefined) cart.metadata = { ...cart.metadata, ...metadata };
    }

    const savedCart = await cart.save();
    
    // Populate for response
    await savedCart.populate('ownerId', 'name email phone');
    await savedCart.populate('storeId', 'name ownerId verified');
    await savedCart.populate('items.productId', 'name productId price brand category description barcode variants images');

    // Sign product images before returning
    return await signCartProductImages(savedCart);
  } catch (err: any) {
    console.error(err);
    // Handle duplicate key error (shouldn't happen with findOne, but just in case)
    if (err.code === 11000 && err.message.includes('ownerId') && err.message.includes('storeId')) {
      // Retry: find and update existing cart
      try {
        const existingCart = await Cart.findOne({ ownerId, storeId });
        if (existingCart) {
          if (items && Array.isArray(items) && items.length > 0) {
            items.forEach((newItem: any) => {
              const existingItemIndex = existingCart.items.findIndex(
                (item: any) => item.productId.toString() === newItem.productId?.toString()
              );
              if (existingItemIndex !== -1) {
                existingCart.items[existingItemIndex].qty += newItem.qty || 1;
                existingCart.items[existingItemIndex].updatedAt = new Date();
              } else {
                existingCart.items.push({
                  productId: newItem.productId,
                  qty: newItem.qty || 1,
                  status: newItem.status || CartItemStatus.PENDING,
                  addedAt: new Date(),
                  updatedAt: new Date(),
                });
              }
            });
          }
          if (name !== undefined) existingCart.name = name;
          if (metadata !== undefined) existingCart.metadata = { ...existingCart.metadata, ...metadata };
          
          const savedCart = await existingCart.save();
          await savedCart.populate('ownerId', 'name email phone');
          await savedCart.populate('storeId', 'name ownerId verified');
          await savedCart.populate('items.productId', 'name productId price brand category description barcode variants images');
          // Sign product images before returning
          return await signCartProductImages(savedCart);
        }
      } catch (retryErr: any) {
        console.error('[Cart Add] Retry failed:', retryErr);
        throw new Exception(`Cart operation failed: ${retryErr.message}`, Exception.Type.InternalError);
      }
    }
    throw new Exception(`Cart creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const Cart = (req as any).models.cart;
  const { ownerId, storeId, name } = req.query;

  // Build filter object
  const filter: any = {};
  if (ownerId) filter.ownerId = ownerId;
  if (storeId) filter.storeId = storeId;
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };

  // No limit on cart items or populate - return full carts so store manager sees all products
  const carts = await Cart.find(filter)
    .populate('ownerId', 'name email phone')
    .populate('storeId', 'name ownerId verified')
    .populate('items.productId', 'name productId price brand category description barcode variants images');
  
  // Sign product images for all carts
  const signedCarts = await Promise.all(
    carts.map((cart: any) => signCartProductImages(cart))
  );
  return signedCarts;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Cart = (req as any).models.cart;
  const cart = await Cart.findById(id)
    .populate('ownerId', 'name email phone')
    .populate('storeId', 'name ownerId verified')
    .populate('items.productId', 'name productId price brand category description barcode variants images');

  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  // Sign product images before returning
  return await signCartProductImages(cart);
};

// Get cart by storeId and ownerId (convenience method - similar to inventory getByStore).
// Returns the full cart with ALL items (no limit on items or populate) so store manager and clients see complete cart.
const getByStoreAndOwner = async (req: Request) => {
  const { storeId, ownerId } = req.params;
  const Cart = (req as any).models.cart;
  
  const cart = await Cart.findOne({ storeId, ownerId })
    .populate('ownerId', 'name email phone')
    .populate('storeId', 'name ownerId verified')
    .populate('items.productId', 'name productId price brand category description barcode variants images'); // no limit - all items

  if (!cart) {
    // Return empty cart structure if not found (similar to inventory)
    return {
      ownerId,
      storeId,
      name: 'Shopping Cart',
      items: [],
      metadata: {},
    };
  }

  // Sign product images before returning
  return await signCartProductImages(cart);
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { name, metadata } = req.body;
  const Cart = (req as any).models.cart;

  const cart = await Cart.findById(id);
  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  if (name !== undefined) cart.name = name;
  if (metadata !== undefined) cart.metadata = { ...cart.metadata, ...metadata };

  const updatedCart = await cart.save();
  return updatedCart;
};

const addItem = async (req: Request) => {
  const { id } = req.params;
  const { productId, qty, status } = req.body;
  const Cart = (req as any).models.cart;
  const Product = (req as any).models.product;

  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  const cart = await Cart.findById(id);
  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  // Check if productId is a valid ObjectId format
  if (!productId || typeof productId !== 'string' || !/^[0-9a-fA-F]{24}$/.test(productId)) {
    throw new Exception(`Invalid product ID format: ${productId}. Must be a valid MongoDB ObjectId.`, Exception.Type.InvalidParam);
  }

  // Check if product exists
  const product = await Product.findById(productId);
  if (!product) {
    throw new Exception(`Product not found with ID: ${productId}`, Exception.Type.NotFound);
  }

  if (!product.isVerified) {
    throw new Exception("This product is not available yet", Exception.Type.InvalidParam);
  }

  // Check if item already exists in cart
  const existingItemIndex = cart.items.findIndex(
    (item: any) => item.productId.toString() === productId
  );

  if (existingItemIndex !== -1) {
    // Update existing item quantity
    cart.items[existingItemIndex].qty += qty || 1;
    cart.items[existingItemIndex].updatedAt = new Date();
  } else {
    // Add new item
    cart.items.push({
      productId,
      qty: qty || 1,
      status: status || CartItemStatus.PENDING,
      addedAt: new Date(),
      updatedAt: new Date(),
    });
  }

  await cart.save();
  
  // Populate for response
  await cart.populate('ownerId', 'name email phone');
  await cart.populate('storeId', 'name ownerId verified');
  await cart.populate('items.productId', 'name productId price brand category description barcode variants images');
  
  // Sign product images before returning
  return await signCartProductImages(cart);
};

const updateItem = async (req: Request) => {
  const { id, productId } = req.params;
  const { qty, status } = req.body;
  const Cart = (req as any).models.cart;
  const Product = (req as any).models.product;

  if (!productId || typeof productId !== 'string' || !/^[0-9a-fA-F]{24}$/.test(productId)) {
    throw new Exception(`Invalid product ID format: ${productId}. Must be a valid MongoDB ObjectId.`, Exception.Type.InvalidParam);
  }

  const cart = await Cart.findById(id);
  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  const productIdStr = String(productId);
  const itemIndex = cart.items.findIndex(
    (item: any) => String(item.productId && item.productId.toString()) === productIdStr
  );

  if (itemIndex === -1) {
    // Item not in cart - upsert: add it with requested qty (handles client sync/race conditions)
    const product = await Product.findById(productIdStr);
    if (!product) {
      throw new Exception(`Product not found with ID: ${productId}`, Exception.Type.NotFound);
    }
    if (!product.isVerified) {
      throw new Exception("This product is not available yet", Exception.Type.InvalidParam);
    }
    const newQty = qty !== undefined && qty > 0 ? qty : 1;
    const newStatus = status && Object.values(CartItemStatus).includes(status) ? status : CartItemStatus.PENDING;
    cart.items.push({
      productId: productIdStr,
      qty: newQty,
      status: newStatus,
      addedAt: new Date(),
      updatedAt: new Date(),
    });
    await cart.save();
    await cart.populate('ownerId', 'name email phone');
    await cart.populate('storeId', 'name ownerId verified');
    await cart.populate('items.productId', 'name productId price brand category description barcode variants images');
    return await signCartProductImages(cart);
  }

  // Build atomic update: use $set with arrayFilters so we don't rely on document version (avoids conflicts when save history runs many updates in parallel).
  const now = new Date();
  const updates: Record<string, unknown> = { "items.$[elem].updatedAt": now };
  if (qty !== undefined) {
    if (qty <= 0) {
      if (status !== undefined) {
        updates["items.$[elem].qty"] = 1;
      } else {
        throw new Exception("Quantity must be greater than 0", Exception.Type.InvalidParam);
      }
    } else {
      updates["items.$[elem].qty"] = qty;
    }
  }
  if (status !== undefined) {
    if (!Object.values(CartItemStatus).includes(status)) {
      throw new Exception("Invalid status", Exception.Type.InvalidParam);
    }
    updates["items.$[elem].status"] = status;
  }

  const productIdObj = new Types.ObjectId(productIdStr);
  const updatedCart = await Cart.findOneAndUpdate(
    { _id: id },
    { $set: updates },
    { arrayFilters: [{ "elem.productId": productIdObj }], new: true }
  );

  if (!updatedCart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  await updatedCart.populate('ownerId', 'name email phone');
  await updatedCart.populate('storeId', 'name ownerId verified');
  await updatedCart.populate('items.productId', 'name productId price brand category description barcode variants images');

  return await signCartProductImages(updatedCart);
};

const removeItem = async (req: Request) => {
  const { id, productId } = req.params;
  const Cart = (req as any).models.cart;

  // Validate productId format (MongoDB ObjectId string) so invalid IDs return 400 instead of 500
  if (!productId || typeof productId !== 'string' || !/^[0-9a-fA-F]{24}$/.test(productId)) {
    throw new Exception(`Invalid product ID format: ${productId}. Must be a valid MongoDB ObjectId.`, Exception.Type.InvalidParam);
  }

  try {
    const cart = await Cart.findById(id);
    if (!cart) {
      throw new Exception("Cart not found", Exception.Type.NotFound);
    }

    const productIdStr = String(productId);
    const itemIndex = cart.items.findIndex(
      (item: any) => String(item.productId && item.productId.toString()) === productIdStr
    );

    if (itemIndex === -1) {
      // Idempotent: item already removed (e.g. by parallel save-history calls) — return current cart
      await cart.populate('ownerId', 'name email phone');
      await cart.populate('storeId', 'name ownerId verified');
      await cart.populate('items.productId', 'name productId price brand category description barcode variants images');
      return await signCartProductImages(cart);
    }

    // Atomic update: $pull removes the item without read-modify-write, avoiding version conflicts when multiple updates run in parallel (e.g. save history).
    const productIdObj = new Types.ObjectId(productIdStr);
    const updatedCart = await Cart.findOneAndUpdate(
      { _id: id },
      { $pull: { items: { productId: productIdObj } } },
      { new: true }
    );

    if (!updatedCart) {
      throw new Exception("Cart not found", Exception.Type.NotFound);
    }

    // Populate for response
    await updatedCart.populate('ownerId', 'name email phone');
    await updatedCart.populate('storeId', 'name ownerId verified');
    await updatedCart.populate('items.productId', 'name productId price brand category description barcode variants images');

    return await signCartProductImages(updatedCart);
  } catch (err: any) {
    if (err instanceof Exception) throw err;
    console.error("[Cart] removeItem unexpected error:", err);
    throw new Exception(`Cart remove item failed: ${err.message}`, Exception.Type.InternalError);
  }
};

const clearItems = async (req: Request) => {
  const { id } = req.params;
  const Cart = (req as any).models.cart;

  const updatedCart = await Cart.findByIdAndUpdate(
    id,
    { $set: { items: [] } },
    { new: true }
  );

  if (!updatedCart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  await updatedCart.populate('ownerId', 'name email phone');
  await updatedCart.populate('storeId', 'name ownerId verified');
  await updatedCart.populate('items.productId', 'name productId price brand category description barcode variants images');

  return await signCartProductImages(updatedCart);
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Cart = (req as any).models.cart;

  const cart = await Cart.findByIdAndDelete(id);
  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  return cart;
};

router.post("/", json(add));
router.get("/", json(find));
router.get("/store/:storeId/owner/:ownerId", json(getByStoreAndOwner)); // Get cart by storeId and ownerId
router.get("/:id", json(get));
router.put("/:id", json(update));
router.post("/:id/items", json(addItem));
router.put("/:id/items/:productId", json(updateItem));
router.delete("/:id/items/:productId", json(removeItem));
router.delete("/:id/items", json(clearItems));
router.delete("/:id", json(remove));

export { router, add };


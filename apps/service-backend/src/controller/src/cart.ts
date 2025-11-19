import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { InferSchemaType } from "../../models/src";
import { CartItemStatus } from "../../models/src/cart";

const router = express.Router();

const add = async (req: Request) => {
  const { ownerId, storeId, name, items, metadata } = req.body;
  const Cart = (req as any).models.cart;

  // At least one of ownerId or storeId should be provided
  if (!ownerId && !storeId) {
    throw new Exception("Either owner ID or store ID is required", Exception.Type.InvalidParam);
  }

  // Define a POJO of type ICart
  type ICart = InferSchemaType<typeof Cart.schema>;

  const newCart: Partial<ICart> = {
    ownerId,
    storeId,
    name,
    items: items || [],
    metadata: metadata || {},
  };

  try {
    // Save the cart to the database
    const cartInstance = new Cart(newCart);
    const savedCart = await cartInstance.save();

    return {
      cart: {
        _id: savedCart._id,
        ownerId: savedCart.ownerId,
        storeId: savedCart.storeId,
        name: savedCart.name,
        items: savedCart.items,
      }
    };
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Cart creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

const bulkAdd = async (req: Request) => {
  const { carts } = req.body;
  const Cart = (req as any).models.cart;

  if (!carts || carts.length === 0) {
    throw new Exception("No carts provided", Exception.Type.InvalidParam);
  }

  type ICart = InferSchemaType<typeof Cart.schema>;

  const results: { ownerId?: string; storeId?: string; _id: string }[] = [];
  const errors: { ownerId?: string; storeId?: string; error: string }[] = [];

  for (const cartDetails of carts) {
    try {
      // Validate required fields
      if (!cartDetails.ownerId && !cartDetails.storeId) {
        throw new Exception("Either owner ID or store ID is required", Exception.Type.InvalidParam);
      }

      // Build new cart object
      const newCart: Partial<ICart> = {
        ownerId: cartDetails.ownerId,
        storeId: cartDetails.storeId,
        name: cartDetails.name,
        items: cartDetails.items || [],
        metadata: cartDetails.metadata || {},
      };

      // Save cart to DB
      const cartInstance = new Cart(newCart);
      const savedCart = await cartInstance.save();

      results.push({
        ownerId: savedCart.ownerId?.toString(),
        storeId: savedCart.storeId?.toString(),
        _id: savedCart._id.toString()
      });
    } catch (error: any) {
      errors.push({
        ownerId: cartDetails.ownerId,
        storeId: cartDetails.storeId,
        error: error.message
      });
    }
  }

  return { results, errors };
};

const find = async (req: Request) => {
  const Cart = (req as any).models.cart;
  const { ownerId, storeId, name } = req.query;

  // Build filter object
  const filter: any = {};
  if (ownerId) filter.ownerId = ownerId;
  if (storeId) filter.storeId = storeId;
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };

  const carts = await Cart.find(filter)
    .populate('ownerId', 'name email phone')
    .populate('storeId', 'name ownerId verified')
    .populate('items.productId', 'name productId price brand');
  return carts;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Cart = (req as any).models.cart;
  const cart = await Cart.findById(id)
    .populate('ownerId', 'name email phone')
    .populate('storeId', 'name ownerId verified')
    .populate('items.productId', 'name productId price brand');

  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  return cart;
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
  const { productId, productSnapshot, qty, status } = req.body;
  const Cart = (req as any).models.cart;
  const Product = (req as any).models.product;

  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  const cart = await Cart.findById(id);
  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  // Check if product exists
  const product = await Product.findById(productId);
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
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
    // Create snapshot if not provided
    const snapshot = productSnapshot || {
      name: product.name,
      price: product.price,
      sku: product.sku,
      brand: product.brand,
      images: product.images,
    };

    // Add new item
    cart.items.push({
      productId,
      productSnapshot: snapshot,
      qty: qty || 1,
      status: status || CartItemStatus.PENDING,
      addedAt: new Date(),
      updatedAt: new Date(),
    });
  }

  await cart.save();
  return { message: "Item added to cart successfully", cart };
};

const updateItem = async (req: Request) => {
  const { id, productId } = req.params;
  const { qty, status, productSnapshot } = req.body;
  const Cart = (req as any).models.cart;

  const cart = await Cart.findById(id);
  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  // Find the item in cart
  const itemIndex = cart.items.findIndex(
    (item: any) => item.productId.toString() === productId
  );

  if (itemIndex === -1) {
    throw new Exception("Item not found in cart", Exception.Type.NotFound);
  }

  // Update item fields
  if (qty !== undefined) {
    if (qty <= 0) {
      throw new Exception("Quantity must be greater than 0", Exception.Type.InvalidParam);
    }
    cart.items[itemIndex].qty = qty;
  }
  if (status !== undefined) {
    if (!Object.values(CartItemStatus).includes(status)) {
      throw new Exception("Invalid status", Exception.Type.InvalidParam);
    }
    cart.items[itemIndex].status = status;
  }
  if (productSnapshot !== undefined) {
    cart.items[itemIndex].productSnapshot = { ...cart.items[itemIndex].productSnapshot, ...productSnapshot };
  }

  cart.items[itemIndex].updatedAt = new Date();

  await cart.save();
  return { message: "Cart item updated successfully", item: cart.items[itemIndex] };
};

const removeItem = async (req: Request) => {
  const { id, productId } = req.params;
  const Cart = (req as any).models.cart;

  const cart = await Cart.findById(id);
  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  // Find the item in cart
  const itemIndex = cart.items.findIndex(
    (item: any) => item.productId.toString() === productId
  );

  if (itemIndex === -1) {
    throw new Exception("Item not found in cart", Exception.Type.NotFound);
  }

  // Remove item from cart
  cart.items.splice(itemIndex, 1);

  await cart.save();
  return { message: "Item removed from cart successfully", cart };
};

const clearItems = async (req: Request) => {
  const { id } = req.params;
  const Cart = (req as any).models.cart;

  const cart = await Cart.findById(id);
  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  cart.items = [];
  await cart.save();

  return { message: "Cart cleared successfully", cart };
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const Cart = (req as any).models.cart;

  const cart = await Cart.findByIdAndDelete(id);
  if (!cart) {
    throw new Exception("Cart not found", Exception.Type.NotFound);
  }

  return { message: "Cart deleted successfully", _id: id };
};

router.post("/", json(add));
router.post("/bulk", json(bulkAdd));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.post("/:id/items", json(addItem));
router.put("/:id/items/:productId", json(updateItem));
router.delete("/:id/items/:productId", json(removeItem));
router.delete("/:id/items", json(clearItems));
router.delete("/:id", json(remove));

export { router, add };


import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IProduct } from "@adipeli/shared-types/src/product";
import { UserRole } from "@adipeli/shared-types/src/user";

const router = express.Router();

const add = async (req: Request) => {
  const { 
    productId, 
    name, 
    description, 
    category, 
    brand, 
    price, 
    currency, 
    skuOrUPC, 
    barcode, 
    dimensions, 
    weight, 
    sizeOrVariant, 
    tags, 
    images, 
    seo, 
    isCoreCatalog,
    createdBy 
  } = req.body;
  const Product = (req as any).models.product;

  // Validate required fields
  if (!productId) {
    throw new Exception("Product ID is required", Exception.Type.InvalidParam);
  }

  if (!name) {
    throw new Exception("Product name is required", Exception.Type.InvalidParam);
  }

  if (!price || price < 0) {
    throw new Exception("Valid price is required", Exception.Type.InvalidParam);
  }

  // All products are automatically verified/approved
  const user = (req as any).user;
  const isVerified = true; // Auto-approve all products
  
  // Set tag based on user role: "new" for admin, "old" for others
  const isAdmin = user && user.role === UserRole.ADMIN;
  const productTag: "new" | "old" = isAdmin ? "new" : "old";

  const newProduct: Partial<IProduct> = {
    productId,
    name,
    description,
    category,
    brand,
    price,
    currency: currency || "INR",
    skuOrUPC,
    barcode,
    dimensions: dimensions || {},
    weight,
    sizeOrVariant: sizeOrVariant || [],
    tags: tags || [],
    images: images || [],
    seo: seo || {},
    isCoreCatalog: isCoreCatalog || false,
    isVerified: isVerified, // Set based on admin status
    tag: productTag, // Set tag based on user role
    meta: {
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: createdBy || undefined,
    },
  };

  try {
    // Check if product with same productId already exists
    const existingProduct = await Product.findOne({ productId });

    if (existingProduct) {
      throw new Exception("Product with this ID already exists", Exception.Type.InvalidParam);
    }

    // Save the product to the database
    const productInstance = new Product(newProduct);
    const savedProduct = await productInstance.save();

    return savedProduct;
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Product creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const Product = (req as any).models.product;
  const { productId, name, category, brand, isCoreCatalog, minPrice, maxPrice, search, includeUnverified, tag } = req.query;

  // Check if user is admin
  const user = (req as any).user;
  const isAdmin = user && user.role === UserRole.ADMIN;

  // Build filter object
  const filter: any = {};
  if (productId) filter.productId = productId;
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };
  if (category) filter.category = category;
  if (brand) filter.brand = brand;
  if (isCoreCatalog !== undefined) filter.isCoreCatalog = isCoreCatalog === "true";
  if (tag) filter.tag = tag; // Filter by tag (new/old)
  
  // Price range filter
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = parseFloat(minPrice as string);
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice as string);
  }

  // Text search
  if (search) {
    filter.$text = { $search: search as string };
  }

  // All products are now auto-verified, so no need to filter by isVerified
  // Only filter if explicitly requested to show unverified products (for backward compatibility)
  if (includeUnverified === "false") {
    // Explicitly request only verified products
    filter.isVerified = true;
  }
  // Otherwise, show all products (since all are now auto-verified)

  const products = await Product.find(filter).sort({ 'meta.createdAt': -1 }); // Sort by newest first
  return products;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const Product = (req as any).models.product;
  const product = await Product.findById(id).populate('meta.createdBy', 'name email');

  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  return product;
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { 
    name, 
    description, 
    category, 
    brand, 
    price, 
    currency, 
    sku, 
    barcode, 
    dimensions, 
    weight, 
    variants, 
    tags, 
    images, 
    seo, 
    isCoreCatalog 
  } = req.body;
  const Product = (req as any).models.product;

  const product = await Product.findById(id);
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  if (name !== undefined) product.name = name;
  if (description !== undefined) product.description = description;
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
  if (images !== undefined) product.images = images;
  if (seo !== undefined) product.seo = { ...product.seo, ...seo };
  if (isCoreCatalog !== undefined) product.isCoreCatalog = isCoreCatalog;

  // Update meta timestamp
  if (!product.meta) product.meta = {};
  product.meta.updatedAt = new Date();

  const updatedProduct = await product.save();
  return updatedProduct;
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

  const product = await Product.findByIdAndDelete(id);
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  return product;
};

// Admin endpoint to verify a product
const verify = async (req: Request) => {
  const { id } = req.params;
  const Product = (req as any).models.product;
  const user = (req as any).user;

  // Check if user is admin
  if (!user || user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can verify products", Exception.Type.AuthFailed);
  }

  const product = await Product.findById(id);
  if (!product) {
    throw new Exception("Product not found", Exception.Type.NotFound);
  }

  product.isVerified = true;
  if (!product.meta) product.meta = {};
  product.meta.updatedAt = new Date();

  const updatedProduct = await product.save();
  return updatedProduct;
};

// Admin endpoint to get pending (unverified) products
const findPending = async (req: Request) => {
  const Product = (req as any).models.product;
  const user = (req as any).user;

  // Check if user is admin
  if (!user || user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can view pending products", Exception.Type.AuthFailed);
  }

  const products = await Product.find({ isVerified: false })
    .populate('meta.createdBy', 'name email')
    .sort({ 'meta.createdAt': -1 }); // Sort by creation date, newest first

  return products;
};

router.post("/", json(add));
router.get("/", json(find));
router.get("/pending", json(findPending)); // Admin only - get unverified products
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/price", json(updatePrice));
router.put("/:id/verify", json(verify)); // Admin only - verify a product
router.delete("/:id", json(remove));

export { router, add };


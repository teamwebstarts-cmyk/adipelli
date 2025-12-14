import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { ICategory } from "@adipeli/shared-types/src/category";

// Try to load icons, fallback to empty object if not available
let icons: Record<string, any> = {};
try {
  // Try to require the icon nodes JSON file
  icons = require("lucide-static/icon-nodes.json");
} catch (error: any) {
  // If the file doesn't exist at that path, the icons endpoint will return an empty list
  // This is not a critical error - the app can still function without the icon list
  console.warn("[Category] Could not load lucide icons from lucide-static/icon-nodes.json");
  console.warn("[Category] The /icons endpoint will return an empty list. Error:", error?.message || error);
}

const router = express.Router();

// Add category
const add = async (req: Request) => {
  const { name, icon, bgGradient} = req.body;
  const Category = (req as any).models.category;

  if (!name) {
    throw new Exception("Category name is required", Exception.Type.InvalidParam);
  }
  const existing = await Category.findOne({ name });
  if (existing) {
    throw new Exception("Category with this name already exists", Exception.Type.InvalidParam);
  }
  const instance = new Category({ name, icon, bgGradient});
  const saved = await instance.save();
  return saved;
};

// Find/list categories
const find = async (req: Request) => {
  const Category = (req as any).models.category;
  const { q } = req.query;

  const filter: any = {};
  if (q) {
    filter.$text = { $search: q as string };
  }
  const categories = await Category.find(filter).sort({ name: 1 });
  return categories;
};

// Get by id
const get = async (req: Request) => {
  const { id } = req.params;
  const Category = (req as any).models.category;

  const category = await Category.findById(id);
  if (!category) {
    throw new Exception("Category not found", Exception.Type.NotFound);
  }
  return category;
};

// Update
const update = async (req: Request) => {
  const { id } = req.params;
  const { name, icon, bgGradient } = req.body;
  const Category = (req as any).models.category;

  const category = await Category.findById(id);
  if (!category) {
    throw new Exception("Category not found", Exception.Type.NotFound);
  }

  if (name !== undefined) category.name = name;
  if (icon !== undefined) category.icon = icon;
  if (bgGradient !== undefined) category.bgGradient = bgGradient;

  const updated = await category.save();
  return updated;
};

// Delete
const remove = async (req: Request) => {
  const { id } = req.params;
  const Category = (req as any).models.category;

  const category = await Category.findByIdAndDelete(id);
  if (!category) {
    throw new Exception("Category not found", Exception.Type.NotFound);
  }
  return category;
};

const getIcons = async (req: Request) => {
  const rawQ = req.query.q;
  const query = typeof rawQ === "string"
    ? rawQ.toLowerCase()
    : Array.isArray(rawQ)
      ? String(rawQ[0]).toLowerCase()
      : "";

  const list = Object.keys(icons);

  const filtered = list.filter((name) =>
    name.toLowerCase().includes(query)
  );

  return {
    count: filtered.length,
    icons: filtered,
  };
};

router.get("/icons", json(getIcons));
router.post("/", json(add));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.delete("/:id", json(remove));

export { router, add };

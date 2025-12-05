import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { ICategory } from "@adipeli/shared-types/src/category";

const icons = require("lucide-static/icon-nodes.json");
const router = express.Router();

// Add category
const add = async (req: Request) => {
  const { name, icon, bgGradient} = req.body;
  const Category = (req as any).models.category;

  if (!name) {
    throw new Exception("Category name is required", Exception.Type.InvalidParam);
  }

  try {
    const existing = await Category.findOne({ name });
    if (existing) {
      throw new Exception("Category with this name already exists", Exception.Type.InvalidParam);
    }

    const instance = new Category({ name, icon, bgGradient});
    const saved = await instance.save();
    return saved;
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Category creation failed: ${err.message}`, Exception.Type.InternalError);
  }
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

const getLucideIcons = async (req: Request) => {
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

router.get("/icons", json(getLucideIcons));
router.post("/", json(add));
router.get("/", json(find));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.delete("/:id", json(remove));

export { router, add };

import express, { Request } from "express";
import { json } from "../../middleware/src/middlewareFactory";
import { Exception } from "../../utils/src/exception";

const router = express.Router();

// Create company
const add = async (req: Request) => {
  const { name, storeCategories } = req.body;
  const Company = (req as any).models.company;

  if (!name || !String(name).trim()) {
    throw new Exception("Company name is required", Exception.Type.InvalidParam);
  }

  const payload: any = {
    name: String(name).trim(),
  };

  if (Array.isArray(storeCategories) && storeCategories.length > 0) {
    payload.storeCategories = storeCategories;
  }

  const instance = new Company(payload);
  const saved = await instance.save();
  return saved;
};

// List / search companies
const find = async (req: Request) => {
  const Company = (req as any).models.company;
  const { q } = req.query;

  const filter: any = {};
  if (q && typeof q === "string" && q.trim()) {
    filter.name = { $regex: q.trim(), $options: "i" };
  }

  const companies = await Company.find(filter).sort({ name: 1 });
  return companies;
};

// Get single company
const get = async (req: Request) => {
  const { id } = req.params;
  const Company = (req as any).models.company;

  const company = await Company.findById(id);
  if (!company) {
    throw new Exception("Company not found", Exception.Type.NotFound);
  }
  return company;
};

// Update company
const update = async (req: Request) => {
  const { id } = req.params;
  const { name, storeCategories } = req.body;
  const Company = (req as any).models.company;

  const company = await Company.findById(id);
  if (!company) {
    throw new Exception("Company not found", Exception.Type.NotFound);
  }

  if (name !== undefined) {
    if (!String(name).trim()) {
      throw new Exception("Company name cannot be empty", Exception.Type.InvalidParam);
    }
    company.name = String(name).trim();
  }

  if (storeCategories !== undefined) {
    if (!Array.isArray(storeCategories)) {
      throw new Exception("storeCategories must be an array", Exception.Type.InvalidParam);
    }
    company.storeCategories = storeCategories;
  }

  const updated = await company.save();
  return updated;
};

// Delete company
const remove = async (req: Request) => {
  const { id } = req.params;
  const Company = (req as any).models.company;

  const deleted = await Company.findByIdAndDelete(id);
  if (!deleted) {
    throw new Exception("Company not found", Exception.Type.NotFound);
  }
  return deleted;
};

router.post("/", json(add));
router.get("/", json(find));
router.get("/:id", json(get));
router.patch("/:id", json(update));
router.delete("/:id", json(remove));

export { router };


import express, { Request, Response, NextFunction } from "express";
import {
  promoAdminService,
  AdminPromoValidationError,
  AdminPromoNotFoundError,
} from "../../services/src/promoProductAdminService";
import { promoProductService } from "../../services/src/promoProductService";

const router = express.Router({ mergeParams: true });

function handleError(next: NextFunction, e: unknown) {
  if (e instanceof AdminPromoValidationError || e instanceof AdminPromoNotFoundError) {
    return next(e);
  }
  return next(e);
}

function paramString(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

/* -------- Public -------- */

router.get("/top-deals", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = req.query as Record<string, string | undefined>;
    const result = await promoProductService.listTopDeals(req, {
      lat: q.lat ? Number(q.lat) : undefined,
      lng: q.lng ? Number(q.lng) : undefined,
      radius: q.radius ? Number(q.radius) : undefined,
      limit: q.limit ? Number(q.limit) : undefined,
    });
    return res.json(result);
  } catch (e) {
    return handleError(next, e);
  }
});

router.get("/by-product/:productId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = paramString(req.params.productId) ?? "";
    const result = await promoProductService.getPromoByProductId(req, productId);
    if (!result) return res.status(404).json({ error: "Not found" });
    return res.json(result);
  } catch (e) {
    return handleError(next, e);
  }
});

router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = paramString(req.params.id) ?? "";
    const result = await promoProductService.getPromoById(req, id);
    if (!result) return res.status(404).json({ error: "Not found" });
    return res.json(result);
  } catch (e) {
    return handleError(next, e);
  }
});

router.get("/:id/progress", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = paramString(req.params.id) ?? "";
    const result = await promoProductService.getMyProgress(req, id);
    if (!result) return res.status(404).json({ error: "Not found" });
    return res.json(result);
  } catch (e) {
    return handleError(next, e);
  }
});

/* -------- Admin -------- */

router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const list = await promoAdminService.list(req, req.query as Record<string, string | undefined>);
    return res.json(list);
  } catch (e) {
    return handleError(next, e);
  }
});

router.get("/:id/admin", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = paramString(req.params.id) ?? "";
    const doc = await promoAdminService.getById(req, id);
    return res.json(doc);
  } catch (e) {
    return handleError(next, e);
  }
});

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doc = await promoAdminService.create(req, req.body);
    return res.status(201).json(doc);
  } catch (e) {
    if (e instanceof AdminPromoValidationError) {
      return res.status(400).json({ error: e.message });
    }
    return next(e);
  }
});

router.put("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = paramString(req.params.id) ?? "";
    const doc = await promoAdminService.update(req, id, req.body);
    return res.json(doc);
  } catch (e) {
    if (e instanceof AdminPromoValidationError) {
      return res.status(400).json({ error: e.message });
    }
    if (e instanceof AdminPromoNotFoundError) {
      return res.status(404).json({ error: e.message });
    }
    return next(e);
  }
});

router.post("/:id/end", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = paramString(req.params.id) ?? "";
    const doc = await promoAdminService.end(req, id);
    return res.json(doc);
  } catch (e) {
    if (e instanceof AdminPromoNotFoundError) {
      return res.status(404).json({ error: e.message });
    }
    return next(e);
  }
});

export { router };

import express, { Request, Response, NextFunction } from "express";
import {
  promoAdminService,
  AdminPromoValidationError,
  AdminPromoNotFoundError,
} from "../../services/src/promoProductAdminService";
import { promoProductService } from "../../services/src/promoProductService";
import { promoProductAnalyticsService } from "../../services/src/promoProductAnalyticsService";
import { RoleBasedAuthorizer } from "../../middleware/src/roleAuthorizer";
import { UserRole } from "@adipeli/shared-types/src/user";

const router = express.Router({ mergeParams: true });
const adminOnly = RoleBasedAuthorizer(UserRole.ADMIN);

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

function sendError(res: Response, status: number, message: string) {
  return res.status(status).json({ error: message });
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

/* -------- Admin --------
 *
 * Route ordering matters: Express matches in registration order, so
 * any specific pattern (`/:id/admin`, `/:id/admin/progress`, etc.) MUST
 * be registered before the catch-all `/:id` matcher. Otherwise a request
 * to `/<id>/admin` would be captured by `/:id` first with the literal
 * string `"<id>/admin"` and fail ObjectId validation.
 */

/* Admin list / create. */
router.get("/", adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const list = await promoAdminService.list(req, req.query as Record<string, string | undefined>);
    return res.json(list);
  } catch (e) {
    return handleError(next, e);
  }
});

router.post("/", adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doc = await promoAdminService.create(req, req.body);
    return res.status(201).json(doc);
  } catch (e) {
    if (e instanceof AdminPromoValidationError) {
      return sendError(res, 400, e.message);
    }
    return next(e);
  }
});

/* Admin per-promo routes. Order: more specific (longer) patterns first. */
router.get("/:id/admin/progress/users", adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = paramString(req.params.id) ?? "";
    const q = req.query as Record<string, string | undefined>;
    const result = await promoProductAnalyticsService.getAdminUserProgress(req, id, {
      page: q.page ? Number(q.page) : undefined,
      pageSize: q.pageSize ? Number(q.pageSize) : undefined,
      status: (q.status as any) ?? undefined,
      sort: (q.sort as any) ?? undefined,
      sortDir: (q.dir as any) ?? undefined,
    });
    return res.json(result);
  } catch (e: any) {
    if (e?.status === 404) return sendError(res, 404, e.message);
    if (e?.message === "Invalid promo id") return sendError(res, 400, e.message);
    return next(e);
  }
});

router.get("/:id/admin/progress", adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = paramString(req.params.id) ?? "";
    const result = await promoProductAnalyticsService.getAdminProgress(req, id);
    return res.json(result);
  } catch (e: any) {
    if (e?.status === 404) return sendError(res, 404, e.message);
    if (e?.message === "Invalid promo id") return sendError(res, 400, e.message);
    return next(e);
  }
});

router.get("/:id/admin", adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = paramString(req.params.id) ?? "";
    const doc = await promoAdminService.getById(req, id);
    return res.json(doc);
  } catch (e) {
    if (e instanceof AdminPromoNotFoundError) return sendError(res, 404, e.message);
    return next(e);
  }
});

router.put("/:id", adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = paramString(req.params.id) ?? "";
    const doc = await promoAdminService.update(req, id, req.body);
    return res.json(doc);
  } catch (e) {
    if (e instanceof AdminPromoValidationError) return sendError(res, 400, e.message);
    if (e instanceof AdminPromoNotFoundError) return sendError(res, 404, e.message);
    return next(e);
  }
});

router.post("/:id/end", adminOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = paramString(req.params.id) ?? "";
    const doc = await promoAdminService.end(req, id);
    return res.json(doc);
  } catch (e) {
    if (e instanceof AdminPromoNotFoundError) return sendError(res, 404, e.message);
    return next(e);
  }
});

/* Public catch-all: lookup a promo by id. MUST come last so the more
 * specific patterns above (`/:id/admin`, `/:id/admin/progress`,
 * `/:id/admin/progress/users`, `/:id/end`) win. */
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

export { router };

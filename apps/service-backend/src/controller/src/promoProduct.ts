import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { UserRole } from "@adipeli/shared-types/src/user";
import {
  PROMO_STATUSES,
  PROMO_COOLDOWNS,
  PROMO_CONDITION_KINDS,
  PROMO_PROGRESS_STATUSES,
  type PromoStatus,
  type PromoCooldown,
  type PromoConditionKind,
  type PromoProgressStatus,
} from "@adipeli/shared-types/src/promoProduct";
import { promoAdminService } from "../../services/src/promoProductAdminService";
import { promoProductAnalyticsService } from "../../services/src/promoProductAnalyticsService";
import { promoProductService, type TopDealsParams } from "../../services/src/promoProductService";

const router = express.Router();

const requireAdmin = (user: any) => {
  if (!user || user.role !== UserRole.ADMIN) {
    throw new Exception("Only admins can manage promotional products", Exception.Type.AuthFailed);
  }
};

// -------------------- Admin CRUD --------------------
// Mounted under /admin/* so the public endpoints can use the cleaner paths
// documented in the plan (`/top-deals`, `/:id`, `/by-product/:productId`).
// Admin client must call /admin, /admin/:id, /admin/:id/progress (Phase 7).

const adminList = async (req: Request) => {
  requireAdmin((req as any).user);
  const q = (req.query ?? {}) as Record<string, string | string[] | undefined>;
  const query: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(q)) {
    if (Array.isArray(v)) query[k] = v[0];
    else query[k] = v;
  }
  return promoAdminService.list(req, query);
};

const adminGet = async (req: Request) => {
  requireAdmin((req as any).user);
  const { id } = req.params;
  return promoAdminService.getById(req, String(id));
};

const adminCreate = async (req: Request) => {
  requireAdmin((req as any).user);
  return promoAdminService.create(req, req.body ?? {});
};

const adminUpdate = async (req: Request) => {
  requireAdmin((req as any).user);
  const { id } = req.params;
  return promoAdminService.update(req, String(id), req.body ?? {});
};

const adminEnd = async (req: Request) => {
  requireAdmin((req as any).user);
  const { id } = req.params;
  return promoAdminService.end(req, String(id));
};

const adminProgress = async (req: Request) => {
  requireAdmin((req as any).user);
  const { id } = req.params;
  return promoProductAnalyticsService.getAdminProgress(req, String(id));
};

const adminUserProgress = async (req: Request) => {
  requireAdmin((req as any).user);
  const { id } = req.params;
  const q = (req.query ?? {}) as Record<string, string | string[] | undefined>;
  const first = (k: string) => {
    const v = q[k];
    if (Array.isArray(v)) return v[0];
    return v;
  };
  return promoProductAnalyticsService.getAdminUserProgress(req, String(id), {
    page: first("page") ? Number(first("page")) : undefined,
    pageSize: first("pageSize") ? Number(first("pageSize")) : undefined,
    status: (first("status") as any) ?? "all",
    sort: (first("sort") as any) ?? "claimsUsed",
    sortDir: ((first("dir") as string) === "asc" ? "asc" : "desc") as "asc" | "desc",
  });
};

router.get("/admin", json(adminList));
router.get("/admin/:id", json(adminGet));
router.post("/admin", json(adminCreate));
router.put("/admin/:id", json(adminUpdate));
router.delete("/admin/:id", json(adminEnd));
router.get("/admin/:id/progress", json(adminProgress));
router.get("/admin/:id/progress/users", json(adminUserProgress));

// -------------------- Public (auth required) --------------------
//
// Mounted at the top of the router so that more-specific paths
// (`/top-deals`, `/by-product/:productId`, `/:id/progress/me`) are
// matched before the generic admin paths.

const requireCustomer = (user: any) => {
  if (!user?._id || user.role !== UserRole.CUSTOMER) {
    throw new Exception("Customers only", Exception.Type.AuthFailed);
  }
};

const publicTopDeals = async (req: Request) => {
  // Any authenticated role can read; admins see the same shape the Finder
  // does so internal previews stay consistent.
  const q = (req.query ?? {}) as Record<string, string | string[] | undefined>;
  const firstNum = (k: string) => {
    const v = q[k];
    if (Array.isArray(v)) return v[0];
    return v;
  };
  const params: TopDealsParams = {
    lat: firstNum("lat") ? Number(firstNum("lat")) : undefined,
    lng: firstNum("lng") ? Number(firstNum("lng")) : undefined,
    radius: firstNum("radius") ? Number(firstNum("radius")) : undefined,
    limit: firstNum("limit") ? Number(firstNum("limit")) : undefined,
  };
  return promoProductService.listTopDeals(req, params);
};

const publicGetById = async (req: Request) => {
  const id = String(req.params.id ?? "");
  const data = await promoProductService.getPromoById(req, id);
  if (!data) throw new Exception("Promo not found", Exception.Type.NotFound);
  return data;
};

const publicGetByProductId = async (req: Request) => {
  const productId = String(req.params.productId ?? "");
  const data = await promoProductService.getPromoByProductId(req, productId);
  if (!data) throw new Exception("No active promo for this product", Exception.Type.NotFound);
  return data;
};

const publicMyProgress = async (req: Request) => {
  const id = String(req.params.id ?? "");
  const data = await promoProductService.getMyProgress(req, id);
  if (!data) throw new Exception("Progress not found", Exception.Type.NotFound);
  return data;
};

router.get("/top-deals", json(publicTopDeals));
router.get("/by-product/:productId", json(publicGetByProductId));
router.get("/:id/progress/me", json(publicMyProgress));
router.get("/:id", json(publicGetById));

export { router };

// Re-export the enums for the admin client to import from a single source
// without pulling in the backend service layer.
export {
  PROMO_STATUSES,
  PROMO_COOLDOWNS,
  PROMO_CONDITION_KINDS,
  PROMO_PROGRESS_STATUSES,
};
export type { PromoStatus, PromoCooldown, PromoConditionKind, PromoProgressStatus };

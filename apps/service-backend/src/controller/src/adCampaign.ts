import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { IAdCampaign, AD_CAMPAIGN_STATUSES } from "@adipeli/shared-types/src/adCampaign";
import { UserRole } from "@adipeli/shared-types/src/user";

const router = express.Router();
import { bucket, bucketName } from "../../config/storage";

// DEBUG MIDDLEWARE
router.use((req, res, next) => {
  console.log(`DEBUG: AdCampaign Router Hit: ${req.method} ${req.url}`);
  next();
});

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

// Helper to sign all creatives in a campaign
const signCampaignCreatives = async (campaign: any) => {
  if (!campaign) return campaign;

  // Handle Mongoose document -> Object conversion if needed
  const c = campaign.toObject ? campaign.toObject() : campaign;

  if (c.creatives && Array.isArray(c.creatives) && c.creatives.length > 0) {
    c.creatives = await Promise.all(c.creatives.map((img: string) => signDocumentUrl(img)));
  }
  return c;
};

const add = async (req: Request) => {
  const { name, target, creatives, startAt, endAt, status, trackingPixels, conversionUrl, bannerConfig } = req.body;
  const AdCampaign = (req as any).models.adCampaign;
  const user = (req as any).user;

  // Validate required fields
  // Enforce creatorId from authenticated user
  const creatorId = user._id;

  if (!name) {
    throw new Exception("Campaign name is required", Exception.Type.InvalidParam);
  }

  const newAdCampaign: Partial<IAdCampaign> = {
    creatorId,
    name,
    target: target || {},
    creatives: creatives || [],
    startAt: startAt ? new Date(startAt) : undefined,
    endAt: endAt ? new Date(endAt) : undefined,
    metrics: {
      impressions: 0,
      clicks: 0,
      conversions: 0,
    },
    status: status || "draft",
    trackingPixels,
    conversionUrl,
    bannerConfig
  };

  try {
    // Validate date range
    if (newAdCampaign.startAt && newAdCampaign.endAt && newAdCampaign.startAt > newAdCampaign.endAt) {
      throw new Exception("Start date must be before end date", Exception.Type.InvalidParam);
    }

    // Save the ad campaign to the database
    const adCampaignInstance = new AdCampaign(newAdCampaign);
    const savedAdCampaign = await adCampaignInstance.save();

    return await signCampaignCreatives(savedAdCampaign);
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Ad campaign creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};


const find = async (req: Request) => {
  const AdCampaign = (req as any).models.adCampaign;
  const { creatorId, name, status, audience } = req.query;
  const user = (req as any).user;

  // Build filter object

  // Build filter object
  const filter: any = {};

  // Permission Logic:
  // If Admin, can view all (or filter by creatorId if provided).
  // If NOT Admin, can ONLY view their own.

  console.log("DEBUG: User Role:", user.role);
  console.log("DEBUG: User ID:", user._id);

  if (user.role === UserRole.ADMIN || user.role === UserRole.OWNER || user.role === UserRole.STORE_MANAGER) {
    if (creatorId) filter.creatorId = creatorId;
  } else {
    filter.creatorId = user._id;
  }

  console.log("DEBUG: Final Filter:", JSON.stringify(filter));

  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };
  if (status) filter.status = status;
  if (audience) filter["target.audience"] = audience;

  const adCampaigns = await AdCampaign.find(filter)
    .populate('creatorId', 'name email phone')
    .sort({ startAt: -1 });

  return await Promise.all(adCampaigns.map(async (c: any) => await signCampaignCreatives(c)));
};

const get = async (req: Request) => {
  const { id } = req.params;
  const AdCampaign = (req as any).models.adCampaign;
  const user = (req as any).user;

  const adCampaign = await AdCampaign.findById(id)
    .populate('creatorId', 'name email phone');

  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  // Permission Check: Admin / Owner / Store manager can view (store manager same as owner)
  if (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    const creatorId = (adCampaign.creatorId as any)._id || adCampaign.creatorId;
    if (creatorId.toString() !== user._id.toString()) {
      throw new Exception("You do not have permission to view this campaign", Exception.Type.AuthFailed);
    }
  }

  return adCampaign;
};

const update = async (req: Request) => {
  const id = req.params.id;
  const { name, target, creatives, startAt, endAt, trackingPixels, conversionUrl, bannerConfig } = req.body;
  const AdCampaign = (req as any).models.adCampaign;
  const user = (req as any).user;

  const adCampaign = await AdCampaign.findById(id);
  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  // Permissions: Admin/Owner/Store manager can update any. Creator can update own. (store manager same as owner)
  let isPrivileged = user.role === UserRole.ADMIN || user.role === UserRole.OWNER || user.role === UserRole.STORE_MANAGER;

  if (!isPrivileged) {
    if (adCampaign.creatorId.toString() !== user._id.toString()) {
      throw new Exception("You do not have permission to edit this campaign", Exception.Type.AuthFailed);
    }
  }

  // Update allowed fields
  if (name !== undefined) adCampaign.name = name;
  if (target !== undefined) adCampaign.target = { ...adCampaign.target, ...target };
  if (creatives !== undefined) adCampaign.creatives = creatives;
  if (startAt !== undefined) adCampaign.startAt = new Date(startAt);
  if (endAt !== undefined) adCampaign.endAt = new Date(endAt);
  if (trackingPixels !== undefined) adCampaign.trackingPixels = trackingPixels;
  if (conversionUrl !== undefined) adCampaign.conversionUrl = conversionUrl;
  if (bannerConfig !== undefined) adCampaign.bannerConfig = bannerConfig;

  // Any update triggering re-approval logic could go here, e.g. set status to 'pending_approval'
  // But for now, we leave status management to updateStatus or separate call.
  // Actually, requirement says "edit... have to take permission". 
  // So we should force status to pending_approval if not draft?
  if (adCampaign.status !== 'draft') {
    adCampaign.status = 'pending_approval';
  }

  // Validate date range
  if (adCampaign.startAt && adCampaign.endAt && adCampaign.startAt > adCampaign.endAt) {
    throw new Exception("Start date must be before end date", Exception.Type.InvalidParam);
  }

  const updatedAdCampaign = await adCampaign.save();
  return await signCampaignCreatives(updatedAdCampaign);
};

const updateStatus = async (req: Request) => {
  const { id } = req.params;
  const { status } = req.body;
  const AdCampaign = (req as any).models.adCampaign;

  if (!status || !AD_CAMPAIGN_STATUSES.includes(status as any)) {
    throw new Exception(`Valid status is required (${AD_CAMPAIGN_STATUSES.join(', ')})`, Exception.Type.InvalidParam);
  }

  const adCampaign = await AdCampaign.findById(id);
  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  adCampaign.status = status;
  await adCampaign.save();

  return adCampaign;
};

const updateMetrics = async (req: Request) => {
  const { id } = req.params;
  const { impressions, clicks, conversions, increment } = req.body;
  const AdCampaign = (req as any).models.adCampaign;

  const adCampaign = await AdCampaign.findById(id);
  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  // Initialize metrics if not present
  if (!adCampaign.metrics) {
    adCampaign.metrics = { impressions: 0, clicks: 0, conversions: 0 };
  }

  // Update metrics (increment or set)
  if (increment) {
    if (impressions !== undefined) adCampaign.metrics.impressions += impressions;
    if (clicks !== undefined) adCampaign.metrics.clicks += clicks;
    if (conversions !== undefined) adCampaign.metrics.conversions += conversions;
  } else {
    if (impressions !== undefined) adCampaign.metrics.impressions = impressions;
    if (clicks !== undefined) adCampaign.metrics.clicks = clicks;
    if (conversions !== undefined) adCampaign.metrics.conversions = conversions;
  }

  await adCampaign.save();

  return adCampaign;
};

const getActive = async (req: Request) => {
  const AdCampaign = (req as any).models.adCampaign;
  const { audience, region, category, storeType } = req.query;

  const now = new Date();

  // Build filter for active campaigns - date filtering
  const dateFilter = {
    $or: [
      { startAt: { $lte: now }, endAt: { $gte: now } },
      { startAt: { $lte: now }, endAt: null },
      { startAt: null, endAt: { $gte: now } },
      { startAt: null, endAt: null }
    ]
  };

  // Build filter for active campaigns
  const filter: any = {
    status: "running",
    ...dateFilter
  };

  // Add targeting filters
  // For array fields, direct assignment works - MongoDB will match if array contains the value
  if (audience) {
    // Check if target.audience array contains the requested audience or "both"
    filter["target.audience"] = { $in: [audience, "both"] };
  }
  if (region) {
    // MongoDB will match if target.regions array contains this region
    filter["target.regions"] = region;
  }
  if (category) {
    // MongoDB will match if target.categories array contains this category
    filter["target.categories"] = category;
  }
  if (storeType) {
    // MongoDB will match if target.storeTypes array contains this storeType
    filter["target.storeTypes"] = storeType;
  }

  const activeAdCampaigns = await AdCampaign.find(filter)
    .populate('creatorId', 'name email')
    .sort({ startAt: -1 });

  return await Promise.all(activeAdCampaigns.map(async (c: any) => await signCampaignCreatives(c)));
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const AdCampaign = (req as any).models.adCampaign;
  const user = (req as any).user;

  const adCampaign = await AdCampaign.findById(id);
  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  // Permissions: Admin/Owner/Store manager can delete any. Creator can delete own. (store manager same as owner)
  let isPrivileged = user.role === UserRole.ADMIN || user.role === UserRole.OWNER || user.role === UserRole.STORE_MANAGER;

  if (!isPrivileged) {
    if (adCampaign.creatorId.toString() !== user._id.toString()) {
      throw new Exception("You do not have permission to delete this campaign", Exception.Type.AuthFailed);
    }
  }

  await AdCampaign.findByIdAndDelete(id);

  return adCampaign;
};

const approve = async (req: Request) => {
  const { id } = req.params;
  const AdCampaign = (req as any).models.adCampaign;
  const user = (req as any).user;

  if (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Only admins can approve campaigns", Exception.Type.AuthFailed);
  }

  // Determine status based on dates
  // If startAt is in the past (or now), and it hasn't ended, set to running immediately
  // Otherwise, set to approved (scheduled)
  const now = new Date();
  let newStatus = "approved";

  const campaign = await AdCampaign.findById(id);
  if (!campaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  if (campaign.startAt && new Date(campaign.startAt) <= now) {
    if (!campaign.endAt || new Date(campaign.endAt) > now) {
      newStatus = "running";
    } else {
      // Effectively ended already, but let's just stick to approved/running logic
      // or maybe we shouldn't approve an expired campaign? 
      // For now, let's allow it, scheduler will end it, or we set it to running and it ends immediately.
      // Let's set it to running so it's "active" for a split second or manual check.
      newStatus = "running";
    }
  }

  // Use findByIdAndUpdate to bypass validation constraints on legacy data
  const adCampaign = await AdCampaign.findByIdAndUpdate(
    id,
    { status: newStatus },
    { new: true }
  );

  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  return adCampaign;
};

const reject = async (req: Request) => {
  const { id } = req.params;
  const AdCampaign = (req as any).models.adCampaign;
  const user = (req as any).user;

  if (user.role !== UserRole.ADMIN && user.role !== UserRole.OWNER && user.role !== UserRole.STORE_MANAGER) {
    throw new Exception("Only admins can reject campaigns", Exception.Type.AuthFailed);
  }

  const adCampaign = await AdCampaign.findByIdAndUpdate(
    id,
    { status: "rejected" },
    { new: true }
  );

  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  return adCampaign;
};


const estimateAudience = async (req: Request) => {
  const { target } = req.body;

  if (!target || !target.audience || !target.regions) {
    return { owners: 0, customers: 0, total: 0 };
  }

  const { audience, regions } = target;

  console.log("DEBUG: estimateAudience target:", JSON.stringify(target));

  const User = (req as any).models.user;
  const Store = (req as any).models.store;

  // Helper to build location query parts
  const buildQueryParts = (targetRegions: string[], fieldPrefix: string) => {
    if (!Array.isArray(targetRegions) || targetRegions.length === 0) return null;

    const parts = targetRegions.map((region: string) => {
      const split = region.split(',').map(p => p.trim());

      // Strategy:
      // 1. Strict match on City/State fields (if they exist)
      // 2. Loose match on 'address' field (if data is unstructured)

      let strictQuery = {};
      let looseQuery = {};

      if (split.length >= 3) {
        // City, State, Country
        const cityInfo = split[0];
        const stateInfo = split[split.length - 2];

        strictQuery = {
          [`${fieldPrefix}.city`]: { $regex: new RegExp(`^${cityInfo}$`, 'i') },
          [`${fieldPrefix}.state`]: { $regex: new RegExp(`^${stateInfo}$`, 'i') }
        };

        // Loose match: check if City is in the address string
        looseQuery = {
          [`${fieldPrefix}.address`]: { $regex: new RegExp(cityInfo, 'i') }
        };

        return { $or: [strictQuery, looseQuery] };

      } else if (split.length === 2) {
        // State, Country
        const stateInfo = split[0];

        strictQuery = { [`${fieldPrefix}.state`]: { $regex: new RegExp(`^${stateInfo}$`, 'i') } };
        looseQuery = { [`${fieldPrefix}.address`]: { $regex: new RegExp(stateInfo, 'i') } };

        return { $or: [strictQuery, looseQuery] };

      } else {
        // Single part: Country or City or State
        const info = split[0];
        return {
          $or: [
            { [`${fieldPrefix}.city`]: { $regex: new RegExp(`^${info}$`, 'i') } },
            { [`${fieldPrefix}.state`]: { $regex: new RegExp(`^${info}$`, 'i') } },
            { [`${fieldPrefix}.address`]: { $regex: new RegExp(info, 'i') } }
          ]
        };
      }
    });
    return { $or: parts };
  };

  const results = { owners: 0, customers: 0, total: 0 };

  if (Array.isArray(audience)) {
    // 1. Calculate Owners Count (Source: Store Collection)
    // Owners are located based on their Store location
    if (audience.some((a: string) => a.toLowerCase().includes('owner'))) {
      const storeLocationQuery = buildQueryParts(regions, 'location');
      if (storeLocationQuery) {
        console.log("DEBUG: Store Query:", JSON.stringify(storeLocationQuery));
        // We count unique owners with stores in these locations
        const owners = await Store.distinct('ownerId', storeLocationQuery);
        console.log("DEBUG: Owners found:", owners.length);
        results.owners = owners.length;
      }
    }

    // 2. Calculate Customers Count (Source: User Collection)
    // Customers are located based on their Profile address OR Recent Locations
    if (audience.some((a: string) => a.toLowerCase().includes('customer'))) {
      const userLocationQuery = buildQueryParts(regions, 'profile.address');
      const recentLocationQuery = buildQueryParts(regions, 'recentLocations');

      console.log("DEBUG: User Location Query:", JSON.stringify(userLocationQuery));

      if (userLocationQuery) {
        const orConditions: any[] = [];
        if (userLocationQuery.$or) orConditions.push(...userLocationQuery.$or);
        if (recentLocationQuery && recentLocationQuery.$or) orConditions.push(...recentLocationQuery.$or);

        if (orConditions.length > 0) {
          const query = {
            role: 'customer',
            $or: orConditions
          };
          console.log("DEBUG: Customer Query:", JSON.stringify(query));
          results.customers = await User.countDocuments(query);
          console.log("DEBUG: Customers found:", results.customers);
        }
      }
    }
  }

  results.total = results.owners + results.customers;
  return results;
};

router.post("/estimate-audience", json(estimateAudience));
router.post("/", json(add));
router.get("/", json(find));
router.get("/active", json(getActive));
// Add Analytics Endpoint (Placeholder for now to prevent 400 errors from clients hitting /analytics)
router.get("/analytics", json(async (req: Request) => {
  // Return empty structure or basic stats if needed
  return { message: "Analytics endpoint ready" };
}));

router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/metrics", json(updateMetrics));
router.delete("/:id", json(remove));
router.post("/:id/approve", json(approve));
router.post("/:id/reject", json(reject));

export { router, add };


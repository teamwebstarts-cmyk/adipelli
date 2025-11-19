import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { InferSchemaType } from "../../models/src";

const router = express.Router();

const add = async (req: Request) => {
  const { manufacturerId, name, target, creatives, budget, startAt, endAt, status } = req.body;
  const AdCampaign = (req as any).models.adCampaign;

  // Validate required fields
  if (!manufacturerId) {
    throw new Exception("Manufacturer ID is required", Exception.Type.InvalidParam);
  }

  if (!name) {
    throw new Exception("Campaign name is required", Exception.Type.InvalidParam);
  }

  // Define a POJO of type IAdCampaign
  type IAdCampaign = InferSchemaType<typeof AdCampaign.schema>;

  const newAdCampaign: Partial<IAdCampaign> = {
    manufacturerId,
    name,
    target: target || {},
    creatives: creatives || [],
    budget: budget || 0,
    startAt: startAt ? new Date(startAt) : undefined,
    endAt: endAt ? new Date(endAt) : undefined,
    metrics: {
      impressions: 0,
      clicks: 0,
      conversions: 0,
    },
    status: status || "draft",
  };

  try {
    // Validate date range
    if (newAdCampaign.startAt && newAdCampaign.endAt && newAdCampaign.startAt > newAdCampaign.endAt) {
      throw new Exception("Start date must be before end date", Exception.Type.InvalidParam);
    }

    // Save the ad campaign to the database
    const adCampaignInstance = new AdCampaign(newAdCampaign);
    const savedAdCampaign = await adCampaignInstance.save();

    return {
      adCampaign: {
        _id: savedAdCampaign._id,
        manufacturerId: savedAdCampaign.manufacturerId,
        name: savedAdCampaign.name,
        target: savedAdCampaign.target,
        budget: savedAdCampaign.budget,
        status: savedAdCampaign.status,
      }
    };
  } catch (err: any) {
    console.error(err);
    throw new Exception(`Ad campaign creation failed: ${err.message}`, Exception.Type.InternalError);
  }
};

const bulkAdd = async (req: Request) => {
  const { adCampaigns } = req.body;
  const AdCampaign = (req as any).models.adCampaign;

  if (!adCampaigns || adCampaigns.length === 0) {
    throw new Exception("No ad campaigns provided", Exception.Type.InvalidParam);
  }

  type IAdCampaign = InferSchemaType<typeof AdCampaign.schema>;

  const results: { manufacturerId: string; name: string; _id: string }[] = [];
  const errors: { manufacturerId?: string; name?: string; error: string }[] = [];

  for (const campaignDetails of adCampaigns) {
    try {
      // Validate required fields
      if (!campaignDetails.manufacturerId) {
        throw new Exception("Manufacturer ID is required", Exception.Type.InvalidParam);
      }

      if (!campaignDetails.name) {
        throw new Exception("Campaign name is required", Exception.Type.InvalidParam);
      }

      // Build new ad campaign object
      const newAdCampaign: Partial<IAdCampaign> = {
        manufacturerId: campaignDetails.manufacturerId,
        name: campaignDetails.name,
        target: campaignDetails.target || {},
        creatives: campaignDetails.creatives || [],
        budget: campaignDetails.budget || 0,
        startAt: campaignDetails.startAt ? new Date(campaignDetails.startAt) : undefined,
        endAt: campaignDetails.endAt ? new Date(campaignDetails.endAt) : undefined,
        metrics: {
          impressions: 0,
          clicks: 0,
          conversions: 0,
        },
        status: campaignDetails.status || "draft",
      };

      // Validate date range
      if (newAdCampaign.startAt && newAdCampaign.endAt && newAdCampaign.startAt > newAdCampaign.endAt) {
        throw new Exception("Start date must be before end date", Exception.Type.InvalidParam);
      }

      // Save ad campaign to DB
      const adCampaignInstance = new AdCampaign(newAdCampaign);
      const savedAdCampaign = await adCampaignInstance.save();

      results.push({
        manufacturerId: savedAdCampaign.manufacturerId.toString(),
        name: savedAdCampaign.name,
        _id: savedAdCampaign._id.toString()
      });
    } catch (error: any) {
      errors.push({
        manufacturerId: campaignDetails.manufacturerId,
        name: campaignDetails.name,
        error: error.message
      });
    }
  }

  return { results, errors };
};

const find = async (req: Request) => {
  const AdCampaign = (req as any).models.adCampaign;
  const { manufacturerId, name, status, audience } = req.query;

  // Build filter object
  const filter: any = {};
  if (manufacturerId) filter.manufacturerId = manufacturerId;
  if (name) filter.name = { $regex: new RegExp(name as string, 'i') };
  if (status) filter.status = status;
  if (audience) filter["target.audience"] = audience;

  const adCampaigns = await AdCampaign.find(filter)
    .populate('manufacturerId', 'name email phone')
    .sort({ startAt: -1 });

  return adCampaigns;
};

const get = async (req: Request) => {
  const { id } = req.params;
  const AdCampaign = (req as any).models.adCampaign;
  const adCampaign = await AdCampaign.findById(id)
    .populate('manufacturerId', 'name email phone');

  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  return adCampaign;
};

const update = async (req: Request) => {
  const { id } = req.params;
  const { name, target, creatives, budget, startAt, endAt } = req.body;
  const AdCampaign = (req as any).models.adCampaign;

  const adCampaign = await AdCampaign.findById(id);
  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  // Update allowed fields
  if (name !== undefined) adCampaign.name = name;
  if (target !== undefined) adCampaign.target = { ...adCampaign.target, ...target };
  if (creatives !== undefined) adCampaign.creatives = creatives;
  if (budget !== undefined) adCampaign.budget = budget;
  if (startAt !== undefined) adCampaign.startAt = new Date(startAt);
  if (endAt !== undefined) adCampaign.endAt = new Date(endAt);

  // Validate date range
  if (adCampaign.startAt && adCampaign.endAt && adCampaign.startAt > adCampaign.endAt) {
    throw new Exception("Start date must be before end date", Exception.Type.InvalidParam);
  }

  const updatedAdCampaign = await adCampaign.save();
  return updatedAdCampaign;
};

const updateStatus = async (req: Request) => {
  const { id } = req.params;
  const { status } = req.body;
  const AdCampaign = (req as any).models.adCampaign;

  const validStatuses = ["draft", "running", "paused", "ended"];
  if (!status || !validStatuses.includes(status)) {
    throw new Exception("Valid status is required (draft, running, paused, ended)", Exception.Type.InvalidParam);
  }

  const adCampaign = await AdCampaign.findById(id);
  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  adCampaign.status = status;
  await adCampaign.save();

  return { message: "Ad campaign status updated successfully", status };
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

  return { 
    message: "Ad campaign metrics updated successfully", 
    metrics: adCampaign.metrics 
  };
};

const getActive = async (req: Request) => {
  const AdCampaign = (req as any).models.adCampaign;
  const { audience, region, category, storeType } = req.query;

  const now = new Date();

  // Build filter for active campaigns
  const filter: any = {
    status: "running",
    $or: [
      { startAt: { $lte: now }, endAt: { $gte: now } },
      { startAt: { $lte: now }, endAt: null },
      { startAt: null, endAt: { $gte: now } },
      { startAt: null, endAt: null }
    ]
  };

  // Add targeting filters
  if (audience) {
    filter.$or = [
      { "target.audience": audience },
      { "target.audience": "both" }
    ];
  }
  if (region) filter["target.regions"] = region;
  if (category) filter["target.categories"] = category;
  if (storeType) filter["target.storeTypes"] = storeType;

  const activeAdCampaigns = await AdCampaign.find(filter)
    .populate('manufacturerId', 'name email')
    .sort({ startAt: -1 });

  return activeAdCampaigns;
};

const remove = async (req: Request) => {
  const { id } = req.params;
  const AdCampaign = (req as any).models.adCampaign;

  const adCampaign = await AdCampaign.findByIdAndDelete(id);
  if (!adCampaign) {
    throw new Exception("Ad campaign not found", Exception.Type.NotFound);
  }

  return { message: "Ad campaign deleted successfully", _id: id };
};

router.post("/", json(add));
router.post("/bulk", json(bulkAdd));
router.get("/", json(find));
router.get("/active", json(getActive));
router.get("/:id", json(get));
router.put("/:id", json(update));
router.put("/:id/status", json(updateStatus));
router.put("/:id/metrics", json(updateMetrics));
router.delete("/:id", json(remove));

export { router, add };


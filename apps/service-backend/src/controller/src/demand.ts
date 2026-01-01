import express, { Request, Response } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { getAggregatedDemand } from "../../services/src/demand";

const router = express.Router();

const getAnalytics = async (req: Request) => {
    const user = (req as any).user;
    const models = (req as any).models;

    try {
        const data = await getAggregatedDemand(models, user._id);
        return data;
    } catch (err: any) {
        console.error(err);
        throw new Exception(`Failed to fetch demand analytics: ${err.message}`, Exception.Type.InternalError);
    }
};

router.get("/analytics", json(getAnalytics));

export { router };

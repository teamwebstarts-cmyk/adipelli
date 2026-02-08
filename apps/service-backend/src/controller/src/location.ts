import express, { Request } from "express";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";
import { googleMapsService } from "./googleMaps";

const router = express.Router();

const autocomplete = async (req: Request) => {
    const { query } = req.query;

    if (!query) {
        throw new Exception("Query is required", Exception.Type.InvalidParam);
    }

    const results = await googleMapsService.autocomplete(String(query), {
        regionCode: "in"
    });

    return results;
};

const placeDetails = async (req: Request) => {
    const { placeId } = req.query;

    if (!placeId) {
        throw new Exception("placeId is required", Exception.Type.InvalidParam);
    }

    const details = await googleMapsService.getPlaceDetails(String(placeId));

    return details;
};

router.get("/autocomplete", json(autocomplete));
router.get("/place-details", json(placeDetails));

const directions = async (req: Request) => {
    const { origin, destination, mode } = req.query;

    if (!origin || !destination) {
        throw new Exception("Origin and destination are required", Exception.Type.InvalidParam);
    }

    const result = await googleMapsService.getDirections(
        String(origin),
        String(destination),
        String(mode || 'driving')
    );

    return result;
};

router.get("/directions", json(directions));

export { router };

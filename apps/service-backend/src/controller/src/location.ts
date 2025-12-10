import express, { Request } from "express";
import axios from "axios";
import { Exception } from "../../utils/src/exception";
import { json } from "../../middleware/src/middlewareFactory";

const router = express.Router();

const GOOGLE_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

const autocomplete = async (req: Request) => {
    const { query } = req.query;

    if (!query) {
        throw new Exception("Query is required", Exception.Type.InvalidParam);
    }

    try {
        const response = await axios.post(
            "https://places.googleapis.com/v1/places:autocomplete",
            {
                input: query,
                includedPrimaryTypes: ["locality"], // CITY/TOWN ONLY
                regionCode: "in" // USA ONLY
            },
            {
                headers: {
                    "Content-Type": "application/json",
                    "X-Goog-Api-Key": GOOGLE_API_KEY,
                    "X-Goog-FieldMask":
                        "suggestions.placePrediction.placeId,suggestions.placePrediction.text"
                }
            }
        );

        console.log("response", response.data);

        const suggestions = response.data?.suggestions || [];

        const formatted = suggestions.map((s: any) => ({
            placeId: s.placePrediction.placeId,
            description: s.placePrediction.text?.text || "",
        }));

        return formatted;

    } catch (err: any) {
        console.error("Google Autocomplete Error:", err?.response?.data || err);
        throw new Exception("Autocomplete failed", Exception.Type.InternalError);
    }
};

const placeDetails = async (req: Request) => {
    const { placeId } = req.query;

    if (!placeId) {
        throw new Exception("placeId is required", Exception.Type.InvalidParam);
    }

    try {
        const response = await axios.get(
            `https://places.googleapis.com/v1/places/${placeId}`,
            {
                headers: {
                    "X-Goog-Api-Key": GOOGLE_API_KEY,
                    "X-Goog-FieldMask": "id,displayName,formattedAddress,location"
                }
            }
        );

        const data = response.data;

        return {
            formattedAddress: data.formattedAddress,
            lat: data.location?.latitude,
            lng: data.location?.longitude,
        };

    } catch (err: any) {
        console.error("Google Place Details Error:", err?.response?.data || err);
        throw new Exception("Place details fetch failed", Exception.Type.InternalError);
    }
};

// ROUTES (same pattern as your product controller)
router.get("/autocomplete", json(autocomplete));
router.get("/place-details", json(placeDetails));

export { router };

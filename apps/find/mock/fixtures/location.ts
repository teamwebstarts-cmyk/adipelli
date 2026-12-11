/**
 * `/location/*` endpoints — autocomplete, place details, directions.
 */

import { MOCK_STORES } from "../data/catalog";
import { matchId, ok, type MockHandler, type MockRequest } from "../router";

/** A fixed set of believable addresses so search feels real offline. */
const MOCK_PLACES = [
  {
    placeId: "place-victoria-rd",
    description: "14 Victoria Rd, Nottingham NG1 2EW, UK",
    lat: 52.9548,
    lng: -1.1505,
  },
  {
    placeId: "place-hockley",
    description: "Hockley, Nottingham NG1 3AA, UK",
    lat: 52.9542,
    lng: -1.1445,
  },
  {
    placeId: "place-beeston",
    description: "Beeston, Nottingham NG9 2ND, UK",
    lat: 52.9278,
    lng: -1.2145,
  },
  {
    placeId: "place-wollaton",
    description: "Wollaton Park, Nottingham NG8 2AE, UK",
    lat: 52.9506,
    lng: -1.2091,
  },
  {
    placeId: "place-city-centre",
    description: "Nottingham City Centre, Old Market Square NG1 2DR, UK",
    lat: 52.9537,
    lng: -1.1505,
  },
  {
    placeId: "place-trent-bridge",
    description: "Trent Bridge, Nottingham NG2 6AG, UK",
    lat: 52.9389,
    lng: -1.1338,
  },
  {
    placeId: "place-station-st",
    description: "1 Station St, Nottingham NG2 3AJ, UK",
    lat: 52.9473,
    lng: -1.1453,
  },
];

/** Turn a place into a route polyline between two nearby points. */
function buildRoute(destinationLat: number, destinationLng: number) {
  const startLat = 52.9548;
  const startLng = -1.1505;
  const steps = 8;
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const ratio = index / steps;
    return {
      latitude: Number((startLat + (destinationLat - startLat) * ratio).toFixed(6)),
      longitude: Number((startLng + (destinationLng - startLng) * ratio).toFixed(6)),
    };
  });

  const encoded = points.map((point) => `${point.latitude},${point.longitude}`).join(";");
  const distanceValue = Math.round(
    Math.abs(destinationLat - startLat) * 111_000 + Math.abs(destinationLng - startLng) * 70_000,
  );
  const durationValue = Math.round(distanceValue / 12);

  return {
    points: encoded,
    distance: `${(distanceValue / 1609.34).toFixed(1)} mi`,
    duration: `${Math.max(2, Math.round(durationValue / 60))} min`,
    distanceValue,
    durationValue,
    steps: [
      {
        distanceMeters: Math.round(distanceValue * 0.4),
        durationSeconds: Math.round(durationValue * 0.4),
        polyline: points.slice(0, 4),
        startLatLng: points[0],
        endLatLng: points[3],
        instruction: "Head north on Victoria Rd",
        maneuver: "straight",
        roadName: "Victoria Rd",
      },
      {
        distanceMeters: Math.round(distanceValue * 0.6),
        durationSeconds: Math.round(durationValue * 0.6),
        polyline: points.slice(3),
        startLatLng: points[3],
        endLatLng: points[points.length - 1],
        instruction: "Turn right towards your destination",
        maneuver: "turn-right",
        roadName: "Main Street",
      },
    ],
  };
}

export const mockLocationHandlers: MockHandler[] = [
  // GET /location/autocomplete?query=
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "location/autocomplete") return null;
    const query = String(request.params.query ?? "").trim().toLowerCase();
    const results = query
      ? MOCK_PLACES.filter((place) => place.description.toLowerCase().includes(query))
      : MOCK_PLACES;
    return ok(results.map(({ placeId, description }) => ({ placeId, description })));
  },

  // GET /location/place-details?placeId=
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "location/place-details") return null;
    const placeId = String(request.params.placeId ?? "");
    const place = MOCK_PLACES.find((row) => row.placeId === placeId) ?? MOCK_PLACES[0];
    return ok({
      formattedAddress: place.description,
      lat: place.lat,
      lng: place.lng,
    });
  },

  // GET /location/directions?origin=&destination=&mode=
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "location/directions") return null;
    const destination = String(request.params.destination ?? "");
    const place =
      MOCK_PLACES.find((row) => row.description === destination) ??
      MOCK_STORES.find((store) => store.name === destination);
    const lat = place && "lat" in place ? place.lat : MOCK_PLACES[0].lat;
    const lng = place && "lng" in place ? place.lng : MOCK_PLACES[0].lng;
    return ok(buildRoute(lat, lng));
  },

  // GET /location/:anything → generic place detail
  (request: MockRequest) => {
    if (request.method !== "get") return null;
    const id = matchId(request.path, "location");
    if (!id) return null;
    return ok({ formattedAddress: MOCK_PLACES[0].description, lat: 52.9548, lng: -1.1505 });
  },
];

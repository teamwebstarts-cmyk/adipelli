require("dotenv").config({ path: require("path").resolve(__dirname, "../../../packages/config/.env"), override: true });
require("dotenv").config({ path: require("path").resolve(__dirname, "../.env"), override: true });
const mask = (s) => (s || "").replace(/\/\/[^@]+@/, "//***@");
console.log("MONGO_DEV_URI:", mask(process.env.MONGO_DEV_URI));
console.log("NODE_ENV:", process.env.NODE_ENV);
console.log("GCS_PROJECT_ID:", process.env.GCS_PROJECT_ID);
console.log("CLIENT_URL:", process.env.CLIENT_URL);


import dotenv from 'dotenv';
import path from 'path';
import axios from 'axios';

// 1. Try loading .env from CWD
const localEnvPath = path.resolve(process.cwd(), '.env');
console.log(`Loading .env from: ${localEnvPath}`);
dotenv.config({ path: localEnvPath });

const TAG = '[DebugMaps]';

async function test() {
    console.log(TAG, "Starting test...");

    // 2. Check API Key
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
        console.error(TAG, "❌ GOOGLE_MAPS_API_KEY is missing from process.env");
        console.log(TAG, "Current Environment Variables:", Object.keys(process.env));
        return;
    }

    console.log(TAG, `✅ Found API Key: ${apiKey.substring(0, 5)}...**********`);

    // 3. Test Geocoding API
    const pincode = "500001";
    console.log(TAG, `Testing Geocoding for Pincode: ${pincode}`);

    try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${pincode}&region=in&key=${apiKey}`;
        console.log(TAG, "Request URL:", url); // CAUTION: Logs key, but useful for user debugging locally

        const resp = await axios.get(url);

        if (resp.data.status === 'OK') {
            const result = resp.data.results[0];
            const fmtAddress = result.formatted_address;
            console.log(TAG, `✅ Success! Resolved to: ${fmtAddress}`);
            console.log(TAG, "Full Response Status:", resp.data.status);
        } else {
            console.error(TAG, `❌ API Error. Status: ${resp.data.status}`);
            console.error(TAG, "Error Message:", resp.data.error_message);
        }
    } catch (err: any) {
        console.error(TAG, "❌ Network/Request Error:", err.message);
        if (err.response) {
            console.error(TAG, "Response Data:", err.response.data);
        }
    }
}

test();


import dotenv from 'dotenv';
import path from 'path';
import axios from 'axios';

const sharedEnvPath = path.resolve(__dirname, '../../../../packages/config/.env');
console.log(`[Debug] Loading .env from: ${sharedEnvPath}`);
dotenv.config({ path: sharedEnvPath });

const apiKey = process.env.GOOGLE_MAPS_API_KEY;
const TAG = '[DebugShared]';

async function test() {
    if (!apiKey) {
        console.error(TAG, "❌ GOOGLE_MAPS_API_KEY missing.");
        return;
    }
    console.log(TAG, `✅ Key found: ${apiKey.substring(0, 5)}...`);

    const pincode = "500001";
    console.log(TAG, `Testing Geocoding for ${pincode}...`);

    try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${pincode}&region=in&key=${apiKey}`;
        const resp = await axios.get(url);

        if (resp.data.status === 'OK') {
            console.log(TAG, `✅ Success! Resolved: ${resp.data.results[0].formatted_address}`);
        } else {
            console.error(TAG, `❌ API Error. Status: ${resp.data.status}`);
            console.error(TAG, "Message:", resp.data.error_message);
        }
    } catch (err: any) {
        console.error(TAG, "❌ Request Error:", err.message);
    }
}

test();

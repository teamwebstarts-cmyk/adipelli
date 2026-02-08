// @ts-nocheck
import { connectDB } from '../database/src';
import * as fs from 'fs';
import * as path from 'path';

const debugAudience = async () => {
    const logFile = path.join(__dirname, 'debug-output.txt');
    const log = (msg: any) => {
        const str = typeof msg === 'object' ? JSON.stringify(msg, null, 2) : msg;
        fs.appendFileSync(logFile, str + '\n');
        console.log(str);
    };

    try {
        fs.writeFileSync(logFile, 'START DEBUG\n');
        log('Connecting to database...');
        const models = await connectDB();
        const Store = models.store;

        // 1. Inspect Stores in Indore
        log("\n--- INSPECTING STORES IN INDORE ---");
        const stores = await Store.find({
            $or: [
                { "location.city": { $regex: /indore/i } },
                { "location.address": { $regex: /indore/i } }
            ]
        }).select('name location ownerId');

        log(`Found ${stores.length} stores matching 'indore'`);
        stores.forEach(s => {
            log(`- Store: ${s.name}, City: '${s.location?.city}', State: '${s.location?.state}', Address: '${s.location?.address}', Zip: '${s.location?.zip}'`);
        });

        // 2. Test Logic from Controller
        log("\n--- TESTING CONTROLLER LOGIC ---");
        const region = "Indore, Madhya Pradesh, India";
        const split = region.split(',').map(p => p.trim());
        // Logic for 3 parts: City, State, Country
        const cityRegex = new RegExp(`^${split[0]}$`, 'i');
        const stateRegex = new RegExp(`^${split[split.length - 2]}$`, 'i');

        log(`City Regex: ${cityRegex}`);
        log(`State Regex: ${stateRegex}`);

        const query = {
            "location.city": { $regex: cityRegex },
            "location.state": { $regex: stateRegex }
        };
        log("Query: " + JSON.stringify(query));

        const count = await Store.countDocuments(query);
        log(`Matched Stores with strict query: ${count}`);

        if (count === 0 && stores.length > 0) {
            log("MISMATCH DETECTED!");
            // Check first store details
            if (stores[0]) {
                log("First store actual values:");
                log({
                    city: stores[0].location?.city,
                    state: stores[0].location?.state,
                    zip: stores[0].location?.zip
                });
            }
        }

        process.exit(0);
    } catch (error) {
        log('Error: ' + error);
        process.exit(1);
    }
};

debugAudience();

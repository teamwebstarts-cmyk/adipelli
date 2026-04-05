#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

function loadEnvFile(filePath) {
    if (!fs.existsSync(filePath)) {
        return;
    }

    const contents = fs.readFileSync(filePath, 'utf8');
    for (const line of contents.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) {
            continue;
        }

        const equalsIndex = trimmed.indexOf('=');
        if (equalsIndex === -1) {
            continue;
        }

        const key = trimmed.slice(0, equalsIndex).trim();
        const value = trimmed.slice(equalsIndex + 1).trim().replace(/^"|"$/g, '');
        if (key && !process.env[key]) {
            process.env[key] = value;
        }
    }
}

loadEnvFile(path.resolve(process.cwd(), 'packages/config/.env'));

function getArg(name, fallback = null) {
    const index = process.argv.indexOf(`--${name}`);
    if (index !== -1 && process.argv[index + 1]) {
        return process.argv[index + 1];
    }
    return fallback;
}

function mimeFromPath(filePath) {
    const extension = path.extname(filePath).toLowerCase();
    if (extension === '.jpg' || extension === '.jpeg') return 'image/jpeg';
    if (extension === '.png') return 'image/png';
    if (extension === '.webp') return 'image/webp';
    if (extension === '.gif') return 'image/gif';
    if (extension === '.heic') return 'image/heic';
    return 'application/octet-stream';
}

function fileToDataUrl(filePath) {
    const buffer = fs.readFileSync(filePath);
    const mimeType = mimeFromPath(filePath);
    return `data:${mimeType};base64,${buffer.toString('base64')}`;
}

function extractJson(text) {
    if (!text) return null;
    const fenced = text.match(/```json\s*([\s\S]*?)```/i);
    const payload = fenced ? fenced[1] : text;
    const start = payload.indexOf('{');
    const end = payload.lastIndexOf('}');
    if (start === -1 || end === -1 || end <= start) return null;
    const jsonText = payload.slice(start, end + 1);
    try {
        return JSON.parse(jsonText);
    } catch {
        return null;
    }
}

function normalizeRawJsonOutput(content) {
    if (!content) {
        return content;
    }

    const dedupedKeys = new Set();
    const lines = content
        .split('\n')
        .map((line) => line.trimEnd());

    const rewritten = [];
    for (const line of lines) {
        const match = line.match(/^"([^"]+)":\s*/);
        if (match) {
            const key = match[1];
            if (dedupedKeys.has(key)) {
                continue;
            }
            dedupedKeys.add(key);
        }
        rewritten.push(line);
    }

    return rewritten.join('\n');
}

function normalizeModelName(model) {
    return model.trim().replace(/^models\//, '');
}

function parseDataUrl(dataUrl) {
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/s);
    if (!match) {
        return {
            mimeType: 'image/jpeg',
            data: dataUrl,
        };
    }

    return {
        mimeType: match[1] || 'image/jpeg',
        data: match[2] || '',
    };
}

function extractGeminiText(payload) {
    const parts = payload?.candidates?.[0]?.content?.parts;
    if (Array.isArray(parts)) {
        return parts.map((part) => (typeof part?.text === 'string' ? part.text : '')).join('');
    }

    return payload?.text || '';
}

async function main() {
    const imagePath = getArg('image');
    const model = getArg('model', process.env.GEMINI_MODEL || 'gemini-2.5-flash');
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_STUDIO_API_KEY;

    if (!imagePath) {
        console.error('Usage: node ai-receipt-extract.js --image path/to/receipt.jpg');
        process.exit(1);
    }

    if (!apiKey) {
        console.error('Missing GEMINI_API_KEY environment variable.');
        process.exit(1);
    }

    const imageUrl = fileToDataUrl(imagePath);
    const { mimeType, data } = parseDataUrl(imageUrl);

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(normalizeModelName(model))}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            systemInstruction: {
                parts: [
                    {
                        text: 'You are a receipt analysis engine for Coffee Streak validation. Return ONLY valid JSON and do not invent values.',
                    },
                ],
            },
            contents: [
                {
                    role: 'user',
                    parts: [
                        { text: 'Extract storeName, merchantAddress, transactionId, transactionIdLabel, receiptDate, receiptTime, subtotal, tax, totalAmount, paymentMethod, items, coffeeDetected, confidence, evidence, missingFields, alternateCandidates, and notes.' },
                        { inline_data: { mime_type: mimeType, data } },
                    ],
                },
            ],
            generationConfig: {
                temperature: 0,
                maxOutputTokens: 2048,
                responseMimeType: 'application/json',
            },
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini request failed (${response.status}): ${errorText}`);
    }

    const payload = await response.json();
    const content = extractGeminiText(payload);
    const normalizedContent = normalizeRawJsonOutput(content);
    const parsed = extractJson(normalizedContent);

    const output = {
        source: 'ai',
        model,
        imagePath: path.resolve(imagePath),
        raw: normalizedContent,
        parsed,
    };

    console.log(JSON.stringify(output, null, 2));
}

main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
});
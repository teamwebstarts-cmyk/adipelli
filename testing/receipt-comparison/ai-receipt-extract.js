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

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

async function main() {
    const imagePath = getArg('image');
    const model =
        getArg('model', process.env.OPENROUTER_RECEIPT_AI_MODEL || 'qwen/qwen3.6-plus:free');
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!imagePath) {
        console.error('Usage: node ai-receipt-extract.js --image path/to/receipt.jpg [--model openrouter/model-id]');
        process.exit(1);
    }

    if (!apiKey) {
        console.error('Missing OPENROUTER_API_KEY environment variable.');
        process.exit(1);
    }

    const imageUrl = fileToDataUrl(imagePath);

    const prompt =
        'Extract storeName, merchantAddress, transactionId, transactionIdLabel, receiptDate, receiptTime, subtotal, tax, totalAmount, paymentMethod, items, coffeeDetected, confidence, evidence, missingFields, alternateCandidates, and notes. Return JSON only.';

    const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'HTTP-Referer': process.env.OPENROUTER_HTTP_REFERER || 'https://adipelli.local',
            'X-Title': 'Adipelli receipt comparison',
        },
        body: JSON.stringify({
            model,
            temperature: 0,
            max_tokens: 4096,
            messages: [
                {
                    role: 'user',
                    content: [
                        {
                            type: 'text',
                            text: `${prompt}\n\nRead this receipt image and return the JSON payload only (no markdown).`,
                        },
                        {
                            type: 'image_url',
                            image_url: { url: imageUrl },
                        },
                    ],
                },
            ],
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenRouter request failed (${response.status}): ${errorText.slice(0, 800)}`);
    }

    const payload = await response.json();
    const content =
        typeof payload?.choices?.[0]?.message?.content === 'string'
            ? payload.choices[0].message.content
            : '';

    const normalizedContent = normalizeRawJsonOutput(content);
    const parsed = extractJson(normalizedContent);

    const output = {
        source: 'ai',
        provider: 'openrouter',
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

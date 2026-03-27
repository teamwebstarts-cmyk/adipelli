#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';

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

async function main() {
    const imagePath = getArg('image');
    const model = getArg('model', process.env.OPENROUTER_MODEL || 'nvidia/nemotron-nano-12b-v2-vl');
    const apiKey = process.env.OPENROUTER_API_KEY;
    const siteUrl = process.env.OPENROUTER_SITE_URL || 'http://localhost';
    const appName = process.env.OPENROUTER_APP_NAME || 'adipelli-receipt-comparison';

    if (!imagePath) {
        console.error('Usage: node ai-receipt-extract.js --image path/to/receipt.jpg');
        process.exit(1);
    }

    if (!apiKey) {
        console.error('Missing OPENROUTER_API_KEY environment variable.');
        process.exit(1);
    }

    const imageUrl = fileToDataUrl(imagePath);

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'HTTP-Referer': siteUrl,
            'X-OpenRouter-Title': appName,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model,
            messages: [
                {
                    role: 'system',
                    content: 'You are a receipt analysis engine for Coffee Streak validation. Read the receipt image carefully and return ONLY valid JSON. Try hard to extract every visible field and do not miss details, but keep the JSON concise enough to complete in one response. Required keys: storeName, merchantAddress, transactionId, transactionIdLabel, receiptDate, receiptTime, subtotal, tax, totalAmount, paymentMethod, items, loyaltyProgram, coffeeDetected, confidence, evidence, missingFields, alternateCandidates, notes. items must be an array of objects with name, quantity, and price when possible. alternateCandidates must be an array of at most 3 objects with label, value, and reason. evidence must be an array of at most 5 short strings explaining which visible text supported each key field. If a field is uncertain, set it to null and explain why in notes or missingFields. Do not invent values. For transactionId selection, use this priority: 1) a clearly labeled receipt/bill/transaction number near the top header, 2) a clearly labeled transaction/bill/receipt number anywhere before the item list, 3) the strongest receipt identifier that is not a card, loyalty, auth, trace, store, or tax number. Do not use invoice, trace, auth, card, loyalty, or store reference numbers as transactionId unless they are the only clearly labeled receipt identifier. If multiple possible IDs exist, pick the best candidate for transactionId and put the others in alternateCandidates. Do not wrap the JSON in markdown.',
                },
                {
                    role: 'user',
                    content: [
                        { type: 'text', text: 'Read this receipt image and return a detailed, strict JSON object for receipt validation. Check the top header first, then the body, then the footer. Prioritize the top receipt number over invoice or loyalty numbers. Verify the transactionId before answering.' },
                        { type: 'image_url', image_url: { url: imageUrl, detail: 'original' } },
                    ],
                },
            ],
            temperature: 0,
            max_tokens: 2048,
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenRouter request failed (${response.status}): ${errorText}`);
    }

    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content ?? '';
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
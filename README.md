# Adipelli Monorepo

Monorepo for the Adipelli apps and backend services.

## What Is In This Repo

- `apps/find` - customer mobile app
- `apps/cart-sync` - owner mobile app
- `apps/web-admin` - admin web app
- `apps/web-warehouse` - warehouse web app
- `apps/web-manufacturer` - manufacturer web app
- `apps/service-backend` - API and backend services
- `testing/receipt-comparison` - local test harness for AI vs OCR receipt extraction

## Prerequisites

- Node.js 20 or newer
- pnpm 10.x
- VS Code

If you use Expo apps, install dependencies first and run the mobile apps from a terminal or device emulator.

## Install Dependencies

From the repo root:

```bash
pnpm install
```

## Recommended Run Order For Coffee Streak Work

If you are working on the Coffee Streak feature, start these in separate terminals:

1. Backend
2. FIND mobile app
3. Cart-Sync mobile app
4. Web Admin if you need admin flows

## Run Commands

### Backend

From the repo root:

```bash
pnpm --filter service-backend dev
```

### FIND Mobile App

From the repo root:

```bash
pnpm --filter find start
```

If you are already inside `apps/find`:

```bash
pnpm start
```

### Cart-Sync Mobile App

From the repo root:

```bash
pnpm --filter cart-sync start
```

If you are already inside `apps/cart-sync`:

```bash
pnpm start
```

### Web Admin

From the repo root:

```bash
pnpm --filter web-admin dev
```

### Web Warehouse

From the repo root:

```bash
pnpm --filter web-warehouse dev
```

### Web Manufacturer

From the repo root:

```bash
pnpm --filter web-manufacturer dev
```

### Start Several Apps Together

From the repo root:

```bash
pnpm dev
```

That root command currently starts:

- `web-admin`
- `web-warehouse`
- `web-manufacturer`
- `service-backend`

It does not start `find` or `cart-sync`, so those still need their own terminal windows.

## What To Use For The Coffee Streak Feature

For the receipt and streak work, the important apps are:

- `find` - customer scan flow and streak UI
- `cart-sync` - owner-side support if needed
- `service-backend` - receipt validation, streak logic, routes, models
- `web-admin` - admin review and analytics screens

The `web-warehouse` and `web-manufacturer` apps are not part of the Coffee Streak flow unless you specifically add warehouse or manufacturer admin work.

## Receipt Comparison Test Harness

The local test harness compares AI receipt extraction against OCR on the same image.

### Files

- `testing/receipt-comparison/ai-receipt-extract.js`
- `testing/receipt-comparison/ocr-receipt-extract.js`
- `testing/receipt-comparison/README.md`

### AI Test Command

Run from `testing/receipt-comparison`:

```bash
$env:OPENROUTER_API_KEY="your_key_here"; node .\ai-receipt-extract.js --image .\image.png
```

Or run from the repo root:

```bash
$env:OPENROUTER_API_KEY="your_key_here"; node .\testing\receipt-comparison\ai-receipt-extract.js --image .\image.png
```

You can also point `--image` at any full path, for example:

```bash
$env:OPENROUTER_API_KEY="your_key_here"; node .\testing\receipt-comparison\ai-receipt-extract.js --image C:\Users\lenovo\source\repos\adipelli\image.png
```

### OCR Test Command

Run from `testing/receipt-comparison`:

```bash
node .\ocr-receipt-extract.js --image .\image.png
```

Or run from the repo root:

```bash
node .\testing\receipt-comparison\ocr-receipt-extract.js --image .\image.png
```

### What The Test Does

- AI script sends the receipt image to OpenRouter and returns structured JSON.
- OCR script sends the same receipt to OCR.space and returns parsed text plus a summary.
- You compare the outputs to see which one is more reliable for your receipts.

## Environment Variables

### AI Receipt Test

- `OPENROUTER_API_KEY` - required for the AI receipt test
- `OPENROUTER_MODEL` - optional, defaults to `nvidia/nemotron-nano-12b-v2-vl`
- `OPENROUTER_SITE_URL` - optional
- `OPENROUTER_APP_NAME` - optional

### OCR Receipt Test

- `OCRSPACE_API_KEY` - optional for OCR.space
- `OCRSPACE_LANGUAGE` - optional, defaults to `eng`

## Notes

- Do not commit API keys into the repo.
- If a command fails, check that you are in the right folder and that the image path exists.
- The root `package.json` has scripts for `mobile-customer` and `mobile-owner`, but those folders do not currently have runnable package manifests in this workspace.

## Suggested VS Code Setup

Open separate terminals for:

1. `pnpm --filter service-backend dev`
2. `pnpm --filter find start`
3. `pnpm --filter cart-sync start`
4. `pnpm --filter web-admin dev` if you need the admin UI

That gives you the fastest path to test the Coffee Streak flow end to end.
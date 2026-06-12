import { Alert, Linking, Share } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import type { CustomerReceiptDetail } from '../../services/purchaseRewards';

function formatCash(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

function formatReceiptDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildReceiptShareText(detail: CustomerReceiptDetail): string {
  const lines = [
    'FYNGO Receipt',
    `Date: ${formatReceiptDate(detail.createdAt)}`,
    `Transaction: ${detail._id}`,
    '',
    'Items:',
    ...detail.items.map(
      (item) =>
        `- ${item.name} (x${item.qty}) ${formatCash(item.totalPrice)}`,
    ),
    '',
    `Subtotal: ${formatCash(detail.totals.subTotal)}`,
    `Tax: ${formatCash(detail.totals.tax)}`,
    `Total Paid: ${formatCash(detail.totals.grandTotal)}`,
  ];
  if (detail.notes?.trim()) {
    lines.splice(3, 0, `Store: ${detail.notes.trim()}`);
  }
  return lines.join('\n');
}

function buildReceiptPdfHtml(detail: CustomerReceiptDetail): string {
  const storeLine = detail.notes?.trim()
    ? `<p><strong>Store:</strong> ${escapeHtml(detail.notes.trim())}</p>`
    : '';
  const itemRows = detail.items
    .map(
      (item) =>
        `<tr>
          <td>${escapeHtml(item.name || 'Item')}</td>
          <td style="text-align:center">${item.qty}</td>
          <td style="text-align:right">${escapeHtml(formatCash(item.totalPrice))}</td>
        </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 24px; color: #111; }
      h1 { font-size: 22px; margin: 0 0 8px; }
      .meta { color: #555; font-size: 13px; margin-bottom: 20px; }
      table { width: 100%; border-collapse: collapse; margin-top: 12px; }
      th, td { padding: 8px 4px; border-bottom: 1px solid #eee; font-size: 14px; vertical-align: top; }
      th { text-align: left; color: #666; font-weight: 600; }
      .totals { margin-top: 16px; font-size: 14px; }
      .totals p { margin: 4px 0; }
      .total { font-size: 18px; font-weight: 700; margin-top: 8px; }
    </style>
  </head>
  <body>
    <h1>Payment Successful</h1>
    <div class="meta">
      <div>Date: ${escapeHtml(formatReceiptDate(detail.createdAt))}</div>
      <div>Transaction ID: ${escapeHtml(detail._id)}</div>
    </div>
    ${storeLine}
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th style="text-align:center">Qty</th>
          <th style="text-align:right">Price</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>
    <div class="totals">
      <p>Subtotal: ${escapeHtml(formatCash(detail.totals.subTotal))}</p>
      <p>Tax: ${escapeHtml(formatCash(detail.totals.tax))}</p>
      <p class="total">Total Paid: ${escapeHtml(formatCash(detail.totals.grandTotal))}</p>
    </div>
  </body>
</html>`;
}

export async function shareReceiptDetail(detail: CustomerReceiptDetail): Promise<void> {
  await Share.share({
    message: buildReceiptShareText(detail),
    title: 'Share Receipt',
  });
}

export async function downloadReceiptPdf(detail: CustomerReceiptDetail): Promise<void> {
  const { uri } = await Print.printToFileAsync({
    html: buildReceiptPdfHtml(detail),
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle: 'Save Receipt PDF',
    });
    return;
  }

  await Share.share({
    url: uri,
    title: 'Receipt PDF',
  });
}

export async function reportReceiptIssue(
  detail: CustomerReceiptDetail,
): Promise<boolean> {
  const date = formatReceiptDate(detail.createdAt);
  const storeLine = detail.notes?.trim() || 'Fyngo Merchant';
  const subject = `Receipt issue – ${storeLine} – ${formatCash(detail.totals.grandTotal)}`;
  const body = [
    'Hi Fyngo Support,',
    '',
    "I'm reporting an issue with this receipt:",
    '',
    `• Store: ${storeLine}`,
    `• Date: ${date}`,
    `• Total: ${formatCash(detail.totals.grandTotal)}`,
    `• Transaction ID: ${detail._id}`,
    '',
    'Describe the issue:',
    '—',
    '',
    'Thanks,',
    '',
    '(Reply directly to this email with any screenshots.)',
  ].join('\n');

  const url = `mailto:findsupport@adipelli.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  try {
    const can = await Linking.canOpenURL(url);
    if (!can) {
      Alert.alert(
        'Email app unavailable',
        'Please send your report to findsupport@adipelli.com.',
      );
      return false;
    }
    await Linking.openURL(url);
    return true;
  } catch {
    Alert.alert(
      'Email app unavailable',
      'Please send your report to findsupport@adipelli.com.',
    );
    return false;
  }
}

import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const isShareCancelled = (err) => {
  const msg = String(err?.message || err || '').toLowerCase();
  return msg.includes('cancel') || msg.includes('abort') || msg.includes('dismiss');
};

/**
 * Older Android WebView–safe file reader (falls back to FileReader when Blob.text() is missing).
 */
export const readFileAsText = (file) => {
  if (file && typeof file.text === 'function') {
    return file.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Could not read file'));
    reader.readAsText(file);
  });
};

/**
 * Native-friendly file export helper:
 * - On Android (Capacitor): writes to Cache and opens the native Share Sheet.
 * - On Web: triggers a clean file download with delayed object URL cleanup.
 */
const shareOrDownloadTextFile = async ({ filename, content, mimeType, title }) => {
  if (Capacitor.isNativePlatform()) {
    const result = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8
    });

    try {
      await Share.share({
        title: title || filename,
        files: [result.uri],
        dialogTitle: title || filename
      });
      return { method: 'native', uri: result.uri, cancelled: false };
    } catch (err) {
      if (isShareCancelled(err)) {
        return { method: 'native', uri: result.uri, cancelled: true };
      }
      throw err;
    }
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { method: 'web', cancelled: false };
};

export const exportJsonBackup = async ({ shop, customers, transactions, cashbook = [], catalog = [], sales = [] }) => {
  const payload = {
    app: 'AltumKhata',
    schemaVersion: 3,
    exportedAt: new Date().toISOString(),
    shop,
    customers,
    transactions,
    cashbook,
    catalog,
    sales
  };
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `AltumKhata_Backup_${dateStamp}.json`;

  const result = await shareOrDownloadTextFile({
    filename,
    content: JSON.stringify(payload, null, 2),
    mimeType: 'application/json',
    title: 'AltumKhata Backup'
  });

  return result.cancelled ? null : payload.exportedAt;
};

export const parseAndValidateBackup = (rawText) => {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file format');
  }
  const customers = Array.isArray(parsed.customers) ? parsed.customers : [];
  const transactions = Array.isArray(parsed.transactions) ? parsed.transactions : [];
  const cashbook = Array.isArray(parsed.cashbook) ? parsed.cashbook : [];
  const catalog = Array.isArray(parsed.catalog) ? parsed.catalog : [];
  const sales = Array.isArray(parsed.sales) ? parsed.sales : [];
  const shop = parsed.shop && typeof parsed.shop === 'object' ? parsed.shop : null;

  if (!shop && customers.length === 0 && transactions.length === 0 && cashbook.length === 0 && catalog.length === 0 && sales.length === 0) {
    throw new Error('Backup file appears to be empty');
  }

  return {
    shop,
    customers,
    transactions,
    cashbook,
    catalog,
    sales,
    exportedAt: parsed.exportedAt || null,
    counts: {
      customers: customers.length,
      transactions: transactions.length,
      cashbook: cashbook.length,
      catalog: catalog.length,
      sales: sales.length
    }
  };
};

const csvEscape = (value) => {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const exportCustomersCsv = async (accounts, lang = 'hi') => {
  const headers =
    lang === 'hi'
      ? ['नाम', 'उर्फ़', 'टाइप', 'गाँव/एरिया', 'फ़ोन', 'कुल दिया', 'कुल मिला', 'नेट बाकी', 'लिमिट', 'तारीख']
      : ['Name', 'Nickname', 'Type', 'Area', 'Phone', 'Total Given', 'Total Received', 'Balance', 'Credit Limit', 'Pay Date'];

  const rows = accounts.map((c) => [
    csvEscape(c.name),
    csvEscape(c.nickname || ''),
    csvEscape(c.accountType || 'customer'),
    csvEscape(c.village || ''),
    csvEscape(c.phone || ''),
    Number(c.totalDiya || 0),
    Number(c.totalLiya || 0),
    Number(c.balance || 0),
    Number(c.creditLimit || 0),
    csvEscape(c.promiseDate || '')
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const dateStamp = new Date().toISOString().slice(0, 10);

  return shareOrDownloadTextFile({
    filename: `AltumKhata_Accounts_${dateStamp}.csv`,
    content: '\uFEFF' + csv,
    mimeType: 'text/csv;charset=utf-8;',
    title: 'AltumKhata Accounts CSV'
  });
};

export const exportTransactionsCsv = async (transactions, accounts, lang = 'hi') => {
  const nameMap = {};
  accounts.forEach((c) => {
    nameMap[c.id] = c.nickname ? `${c.name} (${c.nickname})` : c.name;
  });

  const headers =
    lang === 'hi'
      ? ['तारीख', 'ग्राहक', 'टाइप', 'रकम (₹)', 'कैटेगरी', 'पेमेंट मोड', 'नोट']
      : ['Date', 'Account', 'Type', 'Amount (INR)', 'Tag', 'Payment Mode', 'Note'];

  const sorted = [...transactions].sort(
    (a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0)
  );
  const rows = sorted.map((tx) => {
    const d = new Date(tx.date);
    const dateLabel = Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN');
    return [
      csvEscape(dateLabel),
      csvEscape(nameMap[tx.customerId] || 'Unknown'),
      csvEscape(
        tx.type === 'diya'
          ? lang === 'hi' ? 'उधार दिया' : 'Credit Given'
          : lang === 'hi' ? 'पैसे मिले' : 'Payment Received'
      ),
      Number(tx.amount || 0),
      csvEscape(tx.tag || ''),
      csvEscape(tx.paymentMode || ''),
      csvEscape(tx.note || '')
    ];
  });

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const dateStamp = new Date().toISOString().slice(0, 10);

  return shareOrDownloadTextFile({
    filename: `AltumKhata_Ledger_${dateStamp}.csv`,
    content: '\uFEFF' + csv,
    mimeType: 'text/csv;charset=utf-8;',
    title: 'AltumKhata Ledger CSV'
  });
};

export const exportSalesCsv = async (sales = [], lang = 'hi') => {
  const headers =
    lang === 'hi'
      ? ['बिल नं.', 'तारीख', 'ग्राहक', 'फ़ोन', 'थोक', 'आइटम्स', 'कुल वज़न (kg)', 'सबटोटल', 'छूट', 'GST', 'अतिरिक्त चार्ज', 'कुल बिल', 'पेड', 'बाकी', 'स्टेटस', 'मोड', 'अनुमानित मुनाफा']
      : ['Invoice No', 'Date', 'Customer', 'Phone', 'Bulk', 'Items', 'Total Weight (kg)', 'Subtotal', 'Discount', 'GST', 'Extra Charges', 'Grand Total', 'Paid', 'Due', 'Status', 'Mode', 'Est. Profit'];

  const sorted = [...sales].sort(
    (a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0)
  );
  const rows = sorted.map((s) => {
    const d = new Date(s.date);
    const dateLabel = Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN');
    const itemSummary = (s.items || [])
      .map((it) => `${it.name} (${it.netQty ?? it.qty}${it.unit || ''})`)
      .join('; ');
    return [
      csvEscape(s.invoiceNo || ''),
      csvEscape(dateLabel),
      csvEscape(s.customerName || (lang === 'hi' ? 'कैश ग्राहक' : 'Walk-in')),
      csvEscape(s.customerPhone || ''),
      s.isBulk ? 'YES' : 'NO',
      csvEscape(itemSummary),
      Number(s.totalWeightKg || 0),
      Number(s.subtotal || 0),
      Number(s.discountAmt || 0),
      Number(s.taxAmount || 0),
      Number(s.extraCharges || 0),
      Number(s.grandTotal || 0),
      Number(s.paidAmount || 0),
      Number(s.dueAmount || 0),
      csvEscape(s.paymentStatus || ''),
      csvEscape(s.paymentMode || ''),
      Number(s.estimatedProfit || 0)
    ];
  });

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const dateStamp = new Date().toISOString().slice(0, 10);

  return shareOrDownloadTextFile({
    filename: `AltumKhata_Sales_${dateStamp}.csv`,
    content: '\uFEFF' + csv,
    mimeType: 'text/csv;charset=utf-8;',
    title: 'AltumKhata Sales CSV'
  });
};

export const estimateStorageUsage = () => {
  try {
    let bytes = 0;
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith('altum_')) {
        const val = localStorage.getItem(key) || '';
        bytes += (key.length + val.length) * 2;
      }
    }
    const maxBytes = 5 * 1024 * 1024;
    const kb = Math.round(bytes / 1024);
    const percent = Math.min(100, Math.round((bytes / maxBytes) * 1000) / 10);
    return { bytes, kb, maxKb: Math.round(maxBytes / 1024), percent };
  } catch {
    return { bytes: 0, kb: 0, maxKb: 5120, percent: 0 };
  }
};

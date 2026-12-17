function escapeCsvCell(value) {
  let str = String(value ?? '');
  // Neutralize CSV formula injection in spreadsheet tools
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCsv(transactions) {
  const headers = ['Date', 'Type', 'Category', 'Amount (INR)', 'Payment Method', 'Note'];
  const rows = transactions.map((t) => [
    new Date(t.date).toISOString().split('T')[0],
    t.type,
    t.category,
    t.amount,
    t.paymentMethod || 'UPI',
    t.note || '',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

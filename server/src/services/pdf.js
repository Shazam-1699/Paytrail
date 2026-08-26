import PDFDocument from 'pdfkit';

const INK = '#111826';
const MUTED = '#6B7688';
const CORAL = '#F04E32';
const RULE = '#E3E7ED';

const money = (cents, currency = 'usd') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);

const day = (date) =>
  date ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(date)) : '—';

/**
 * Renders a one-page invoice PDF and returns the document as a readable stream,
 * so the route can pipe it straight to the response without buffering.
 */
export function buildInvoicePdf({ invoice, user }) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const client = invoice.clientId;
  const left = doc.page.margins.left;
  const right = doc.page.width - doc.page.margins.right;

  // Header
  doc.fillColor(CORAL).fontSize(22).font('Helvetica-Bold').text('PayTrail', left, 55);
  doc
    .fillColor(INK)
    .fontSize(22)
    .text('INVOICE', left, 55, { align: 'right' })
    .fontSize(10)
    .font('Helvetica')
    .fillColor(MUTED)
    .text(invoice.number, { align: 'right' });

  doc.moveTo(left, 95).lineTo(right, 95).strokeColor(RULE).stroke();

  // Parties
  const partyTop = 120;
  doc.fontSize(9).fillColor(MUTED).font('Helvetica-Bold').text('FROM', left, partyTop);
  doc
    .fontSize(11)
    .fillColor(INK)
    .font('Helvetica')
    .text(user.name || user.email, left, partyTop + 16)
    .fillColor(MUTED)
    .fontSize(10)
    .text(user.email);

  const billToX = left + 280;
  doc.fontSize(9).fillColor(MUTED).font('Helvetica-Bold').text('BILL TO', billToX, partyTop);
  doc
    .fontSize(11)
    .fillColor(INK)
    .font('Helvetica')
    .text(client?.name ?? 'Client', billToX, partyTop + 16)
    .fillColor(MUTED)
    .fontSize(10)
    .text(client?.company || client?.email || '');

  // Dates and status
  const metaTop = partyTop + 70;
  doc.fontSize(9).fillColor(MUTED).font('Helvetica-Bold');
  doc.text('ISSUED', left, metaTop);
  doc.text('DUE', left + 140, metaTop);
  doc.text('STATUS', left + 280, metaTop);
  doc.fontSize(10).fillColor(INK).font('Helvetica');
  doc.text(day(invoice.createdAt), left, metaTop + 14);
  doc.text(day(invoice.dueDate), left + 140, metaTop + 14);
  doc
    .fillColor(invoice.status === 'paid' ? '#0D8377' : CORAL)
    .font('Helvetica-Bold')
    .text(invoice.status.toUpperCase(), left + 280, metaTop + 14);

  // Line item table
  let y = metaTop + 55;
  const qtyX = left + 300;
  const priceX = left + 360;
  const amountX = right - 90;

  doc.fontSize(9).fillColor(MUTED).font('Helvetica-Bold');
  doc.text('DESCRIPTION', left, y);
  doc.text('QTY', qtyX, y, { width: 40, align: 'right' });
  doc.text('RATE', priceX, y, { width: 70, align: 'right' });
  doc.text('AMOUNT', amountX, y, { width: 90, align: 'right' });

  y += 16;
  doc.moveTo(left, y).lineTo(right, y).strokeColor(RULE).stroke();
  y += 12;

  doc.font('Helvetica').fontSize(10).fillColor(INK);
  for (const item of invoice.lineItems) {
    const height = doc.heightOfString(item.description, { width: 280 });
    doc.text(item.description, left, y, { width: 280 });
    doc.text(String(item.quantity), qtyX, y, { width: 40, align: 'right' });
    doc.text(money(item.unitPrice, invoice.currency), priceX, y, { width: 70, align: 'right' });
    doc.text(money(item.quantity * item.unitPrice, invoice.currency), amountX, y, {
      width: 90,
      align: 'right',
    });
    y += Math.max(height, 14) + 10;
  }

  // Total
  doc.moveTo(priceX, y).lineTo(right, y).strokeColor(RULE).stroke();
  y += 12;
  doc.font('Helvetica-Bold').fontSize(12).fillColor(INK);
  doc.text('Total', priceX, y, { width: 70, align: 'right' });
  doc.text(money(invoice.total, invoice.currency), amountX, y, { width: 90, align: 'right' });

  if (invoice.notes) {
    y += 50;
    doc.font('Helvetica-Bold').fontSize(9).fillColor(MUTED).text('NOTES', left, y);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor(INK)
      .text(invoice.notes, left, y + 14, { width: 380 });
  }

  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(MUTED)
    .text('Generated with PayTrail', left, doc.page.height - 70, {
      width: right - left,
      align: 'center',
    });

  doc.end();
  return doc;
}

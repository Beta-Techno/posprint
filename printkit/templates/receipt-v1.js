/**
 * Receipt Template v1
 * Standard POS receipt with header, items, totals, footer
 */

import { text, row, hr, gap, cut } from '../ast/nodes.js';

export function receiptV1(data, profile) {
  const nodes = [];

  // Header
  nodes.push(gap(1));
  nodes.push(text(data.store_name || 'Store', { align: 'center', bold: true, width: 2 }));

  if (data.store_address) {
    nodes.push(text(data.store_address, { align: 'center' }));
  }

  if (data.store_phone) {
    nodes.push(text(data.store_phone, { align: 'center' }));
  }

  nodes.push(gap(1));
  nodes.push(hr('='));

  // Transaction info
  const date = data.date || new Date().toLocaleString();
  nodes.push(row([
    { text: 'Date:', align: 'left', width: 1 },
    { text: date, align: 'right', width: 2 }
  ]));

  if (data.order_id) {
    nodes.push(row([
      { text: 'Order:', align: 'left', width: 1 },
      { text: data.order_id, align: 'right', width: 2 }
    ]));
  }

  if (data.cashier) {
    nodes.push(row([
      { text: 'Cashier:', align: 'left', width: 1 },
      { text: data.cashier, align: 'right', width: 2 }
    ]));
  }

  nodes.push(hr('='));
  nodes.push(gap(1));

  // Items
  if (data.items && data.items.length > 0) {
    // Column headers
    nodes.push(row([
      { text: 'QTY', align: 'left', width: 1 },
      { text: 'ITEM', align: 'left', width: 3 },
      { text: 'PRICE', align: 'right', width: 2 }
    ]));
    nodes.push(hr('-'));

    // Item rows
    data.items.forEach(item => {
      const qty = item.qty || 1;
      const name = item.name || 'Item';
      const price = formatMoney(item.price || 0);

      nodes.push(row([
        { text: String(qty), align: 'left', width: 1 },
        { text: name, align: 'left', width: 3 },
        { text: price, align: 'right', width: 2 }
      ]));
    });

    nodes.push(gap(1));
  }

  // Totals
  nodes.push(hr('-'));

  if (data.subtotal !== undefined) {
    nodes.push(row([
      { text: 'Subtotal:', align: 'left', width: 3 },
      { text: formatMoney(data.subtotal), align: 'right', width: 1 }
    ]));
  }

  if (data.tax !== undefined) {
    nodes.push(row([
      { text: 'Tax:', align: 'left', width: 3 },
      { text: formatMoney(data.tax), align: 'right', width: 1 }
    ]));
  }

  if (data.discount !== undefined && data.discount > 0) {
    nodes.push(row([
      { text: 'Discount:', align: 'left', width: 3 },
      { text: '-' + formatMoney(data.discount), align: 'right', width: 1 }
    ]));
  }

  nodes.push(hr('='));

  const total = data.total || 0;
  nodes.push(row([
    { text: 'TOTAL:', align: 'left', width: 3, bold: true },
    { text: formatMoney(total), align: 'right', width: 1 }
  ]));
  nodes.push(text(formatMoney(total), { align: 'right', bold: true, width: 2, height: 2 }));

  nodes.push(hr('='));
  nodes.push(gap(1));

  // Payment
  if (data.payment_method) {
    nodes.push(row([
      { text: 'Payment:', align: 'left', width: 2 },
      { text: data.payment_method, align: 'right', width: 2 }
    ]));
  }

  if (data.amount_paid !== undefined) {
    nodes.push(row([
      { text: 'Paid:', align: 'left', width: 2 },
      { text: formatMoney(data.amount_paid), align: 'right', width: 2 }
    ]));
  }

  if (data.change !== undefined && data.change > 0) {
    nodes.push(row([
      { text: 'Change:', align: 'left', width: 2 },
      { text: formatMoney(data.change), align: 'right', width: 2 }
    ]));
  }

  // Footer
  nodes.push(gap(2));
  nodes.push(text(data.footer_message || 'Thank you for your business!', { align: 'center' }));

  if (data.footer_message_2) {
    nodes.push(text(data.footer_message_2, { align: 'center' }));
  }

  nodes.push(gap(1));

  // Cut
  nodes.push(cut());

  return nodes;
}

function formatMoney(amount) {
  return '$' + Number(amount).toFixed(2);
}

export default receiptV1;

const printerService = require('../services/printer');

/**
 * Test print - simple test page
 */
async function test() {
  const printer = printerService.getPrinter();
  printer.clear();

  printer.alignCenter();
  printer.bold(true);
  printer.println('POSPrint Test');
  printer.bold(false);
  printer.drawLine();
  printer.println('');
  printer.alignLeft();
  printer.println('Printer: Star TSP 100');
  printer.println(`Date: ${new Date().toLocaleString()}`);
  printer.println('');
  printer.println('If you can read this,');
  printer.println('the printer is working!');
  printer.println('');
  printer.cut();

  await printerService.execute();
}

/**
 * Receipt template
 */
async function receipt(data) {
  const {
    items = [],
    total = 0,
    storeName = 'Store',
    date = new Date().toLocaleString()
  } = data;

  const printer = printerService.getPrinter();
  printer.clear();

  // Header
  printer.alignCenter();
  printer.bold(true);
  printer.println(storeName);
  printer.bold(false);
  printer.println(date);
  printer.drawLine();
  printer.println('');

  // Items
  printer.alignLeft();
  items.forEach(item => {
    const name = item.name || 'Item';
    const price = (item.price || 0).toFixed(2);
    const qty = item.qty || 1;

    if (qty > 1) {
      printer.println(`${name} x${qty}`);
      printer.tableCustom([
        { text: '', align: 'LEFT', width: 0.7 },
        { text: `$${price}`, align: 'RIGHT', width: 0.3 }
      ]);
    } else {
      printer.tableCustom([
        { text: name, align: 'LEFT', width: 0.7 },
        { text: `$${price}`, align: 'RIGHT', width: 0.3 }
      ]);
    }
  });

  // Total
  printer.println('');
  printer.drawLine();
  printer.bold(true);
  printer.tableCustom([
    { text: 'TOTAL', align: 'LEFT', width: 0.7 },
    { text: `$${total.toFixed(2)}`, align: 'RIGHT', width: 0.3 }
  ]);
  printer.bold(false);

  printer.println('');
  printer.alignCenter();
  printer.println('Thank you!');
  printer.println('');
  printer.cut();

  await printerService.execute();
}

/**
 * Label template
 */
async function label(data) {
  const { text, barcode } = data;

  const printer = printerService.getPrinter();
  printer.clear();

  printer.alignCenter();
  printer.bold(true);
  printer.println(text);
  printer.bold(false);

  if (barcode) {
    printer.println('');
    printer.printBarcode(barcode);
  }

  printer.println('');
  printer.cut();

  await printerService.execute();
}

/**
 * Custom template - print arbitrary lines
 */
async function custom(data) {
  const { lines = [] } = data;

  const printer = printerService.getPrinter();
  printer.clear();

  lines.forEach(line => {
    if (typeof line === 'string') {
      printer.println(line);
    } else if (typeof line === 'object') {
      // Support formatting options
      const { text, align, bold } = line;

      if (align === 'center') printer.alignCenter();
      else if (align === 'right') printer.alignRight();
      else printer.alignLeft();

      if (bold) printer.bold(true);

      printer.println(text || '');

      if (bold) printer.bold(false);
      printer.alignLeft();
    }
  });

  printer.println('');
  printer.cut();

  await printerService.execute();
}

module.exports = {
  test,
  receipt,
  label,
  custom
};

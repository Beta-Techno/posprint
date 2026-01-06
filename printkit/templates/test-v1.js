/**
 * Test Template v1
 * Simple test page for printer validation
 */

import { text, row, hr, gap, barcode, cut } from '../ast/nodes.js';

export function testV1(data, profile) {
  const nodes = [];

  nodes.push(gap(1));
  nodes.push(text('PRINTER TEST PAGE', { align: 'center', bold: true, width: 2 }));
  nodes.push(hr('='));
  nodes.push(gap(1));

  // Printer info
  nodes.push(text('Printer Profile:', { bold: true }));
  nodes.push(text(`  ${profile.name}`));
  nodes.push(text(`  Paper: ${profile.paper.width_mm}mm`));
  nodes.push(text(`  Chars/line: ${profile.paper.chars_per_line}`));
  nodes.push(gap(1));

  // Current time
  nodes.push(text('Test Time:', { bold: true }));
  nodes.push(text(`  ${new Date().toLocaleString()}`));
  nodes.push(gap(1));

  // Alignment test
  nodes.push(text('Alignment Test:', { bold: true }));
  nodes.push(text('Left aligned text', { align: 'left' }));
  nodes.push(text('Center aligned text', { align: 'center' }));
  nodes.push(text('Right aligned text', { align: 'right' }));
  nodes.push(gap(1));

  // Style test
  nodes.push(text('Style Test:', { bold: true }));
  nodes.push(text('Normal text'));
  nodes.push(text('Bold text', { bold: true }));
  nodes.push(text('Underline text', { underline: true }));
  nodes.push(text('Double width', { width: 2 }));
  nodes.push(text('Double height', { height: 2 }));
  nodes.push(gap(1));

  // Table test
  nodes.push(text('Table Test:', { bold: true }));
  nodes.push(row([
    { text: 'COL1', align: 'left', width: 1 },
    { text: 'COL2', align: 'center', width: 2 },
    { text: 'COL3', align: 'right', width: 1 }
  ]));
  nodes.push(hr('-'));
  nodes.push(row([
    { text: 'A', align: 'left', width: 1 },
    { text: 'B', align: 'center', width: 2 },
    { text: 'C', align: 'right', width: 1 }
  ]));
  nodes.push(row([
    { text: '1', align: 'left', width: 1 },
    { text: '2', align: 'center', width: 2 },
    { text: '3', align: 'right', width: 1 }
  ]));
  nodes.push(gap(1));

  // Barcode test
  if (profile.capabilities.barcode_native) {
    nodes.push(text('Barcode Test:', { bold: true }));
    nodes.push(barcode('code128', '123456789', { align: 'center' }));
    nodes.push(gap(1));
  }

  // Success message
  nodes.push(hr('='));
  nodes.push(gap(1));
  nodes.push(text('If you can read this,', { align: 'center' }));
  nodes.push(text('the printer is working!', { align: 'center', bold: true }));
  nodes.push(gap(1));
  nodes.push(hr('='));

  nodes.push(cut());

  return nodes;
}

export default testV1;

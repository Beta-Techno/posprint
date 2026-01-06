/**
 * Example: Print a receipt
 * Usage: node examples/print-receipt.js [fixture-file]
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3000';

async function printReceipt(fixtureFile) {
  // Load fixture data
  const fixturePath = path.join(__dirname, '..', 'fixtures', fixtureFile || 'receipt-sample.json');

  if (!fs.existsSync(fixturePath)) {
    console.error(`Fixture file not found: ${fixturePath}`);
    process.exit(1);
  }

  const receiptData = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

  const printJob = {
    request_id: crypto.randomUUID(),
    template_id: 'receipt',
    template_version: '1',
    destination: 'default',
    data: receiptData,
    meta: {
      source: 'example-script',
      fixture: fixtureFile
    }
  };

  console.log(`Submitting receipt to print gateway...`);
  console.log(`  Store: ${receiptData.store_name}`);
  console.log(`  Items: ${receiptData.items.length}`);
  console.log(`  Total: $${receiptData.total.toFixed(2)}`);

  try {
    const response = await fetch(`${SERVER_URL}/print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(printJob)
    });

    const result = await response.json();

    if (result.success) {
      console.log('\n✓ Receipt printed successfully!');
      console.log(`  Request ID: ${result.request_id}`);
      console.log(`  CUPS Job ID: ${result.cups_job_id}`);
      console.log(`  Queue: ${result.cups_queue}`);
      console.log(`  Render time: ${result.render_ms}ms`);
      console.log(`  Bytes: ${result.bytes_length}`);
      console.log(`  Hash: ${result.bytes_sha256.substring(0, 16)}...`);
    } else {
      console.error('\n✗ Print failed:', result.error);
      if (result.details) {
        console.error('  Details:', result.details);
      }
    }
  } catch (error) {
    console.error('\n✗ Error:', error.message);
  }
}

const fixtureArg = process.argv[2];
printReceipt(fixtureArg);

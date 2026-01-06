/**
 * Example: Print a test page
 * Usage: node examples/print-test.js
 */

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3000';

async function printTestPage() {
  const printJob = {
    request_id: crypto.randomUUID(),
    template_id: 'test',
    template_version: '1',
    destination: 'default',
    data: {}
  };

  console.log('Submitting test page to print gateway...');

  try {
    const response = await fetch(`${SERVER_URL}/print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(printJob)
    });

    const result = await response.json();

    if (result.success) {
      console.log('✓ Print job submitted successfully!');
      console.log(`  Request ID: ${result.request_id}`);
      console.log(`  CUPS Job ID: ${result.cups_job_id}`);
      console.log(`  Template: ${result.template}`);
      console.log(`  Render time: ${result.render_ms}ms`);
      console.log(`  Bytes: ${result.bytes_length}`);
    } else {
      console.error('✗ Print job failed:', result.error);
    }
  } catch (error) {
    console.error('✗ Error:', error.message);
  }
}

printTestPage();

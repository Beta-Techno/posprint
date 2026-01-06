// Example: Print a test receipt
// Usage: node examples/test-receipt.js

const SERVER_URL = 'http://localhost:3000';

async function printReceipt() {
  const receipt = {
    storeName: 'My Coffee Shop',
    date: new Date().toLocaleString(),
    items: [
      { name: 'Espresso', price: 3.50, qty: 2 },
      { name: 'Croissant', price: 4.00, qty: 1 },
      { name: 'Orange Juice', price: 5.00, qty: 1 }
    ],
    total: 16.00
  };

  try {
    const response = await fetch(`${SERVER_URL}/print/receipt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(receipt)
    });

    const result = await response.json();
    console.log('Result:', result);
  } catch (error) {
    console.error('Error:', error.message);
  }
}

printReceipt();

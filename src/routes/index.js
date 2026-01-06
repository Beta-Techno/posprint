const express = require('express');
const router = express.Router();
const templates = require('../templates');

// Test endpoint
router.post('/test', async (req, res) => {
  try {
    await templates.test();
    res.json({ success: true, message: 'Test print sent' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Receipt endpoint
router.post('/receipt', async (req, res) => {
  try {
    const { items, total, storeName, date } = req.body;

    if (!items || !total) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: items, total'
      });
    }

    await templates.receipt({ items, total, storeName, date });
    res.json({ success: true, message: 'Receipt printed' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Label endpoint
router.post('/label', async (req, res) => {
  try {
    const { text, barcode } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: text'
      });
    }

    await templates.label({ text, barcode });
    res.json({ success: true, message: 'Label printed' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generic/custom endpoint
router.post('/custom', async (req, res) => {
  try {
    const { lines } = req.body;

    if (!lines || !Array.isArray(lines)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: lines (array)'
      });
    }

    await templates.custom({ lines });
    res.json({ success: true, message: 'Custom print sent' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = { print: router };

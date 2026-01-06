/**
 * Template registry - maps template_id@version to implementation
 */

import receiptV1 from './receipt-v1.js';
import testV1 from './test-v1.js';

export const TEMPLATES = {
  'receipt@1': {
    id: 'receipt',
    version: '1',
    name: 'Standard Receipt',
    description: 'POS receipt with items, totals, payment info',
    render: receiptV1,
    schema: {
      required: ['items', 'total'],
      optional: ['store_name', 'store_address', 'store_phone', 'order_id', 'cashier', 'date',
                 'subtotal', 'tax', 'discount', 'payment_method', 'amount_paid', 'change',
                 'footer_message', 'footer_message_2']
    }
  },

  'test@1': {
    id: 'test',
    version: '1',
    name: 'Test Page',
    description: 'Printer validation test page',
    render: testV1,
    schema: {
      required: [],
      optional: []
    }
  }
};

/**
 * Get a template by id@version
 */
export function getTemplate(templateKey) {
  const template = TEMPLATES[templateKey];
  if (!template) {
    throw new Error(`Template not found: ${templateKey}`);
  }
  return template;
}

/**
 * Validate template data against schema (basic)
 */
export function validateTemplateData(template, data) {
  const errors = [];

  // Check required fields
  template.schema.required.forEach(field => {
    if (!(field in data)) {
      errors.push(`Missing required field: ${field}`);
    }
  });

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Render a template to AST
 */
export function renderTemplate(templateKey, data, profile) {
  const template = getTemplate(templateKey);

  // Validate data
  const validation = validateTemplateData(template, data);
  if (!validation.valid) {
    throw new Error(`Template data validation failed: ${validation.errors.join(', ')}`);
  }

  // Render to AST
  return template.render(data, profile);
}

export default {
  TEMPLATES,
  getTemplate,
  validateTemplateData,
  renderTemplate
};

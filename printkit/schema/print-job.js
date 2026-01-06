/**
 * PrintJob schema - the contract between apps and the print platform
 */

export class PrintJob {
  constructor(data) {
    this.request_id = data.request_id || crypto.randomUUID();
    this.idempotency_key = data.idempotency_key || null;
    this.template_id = data.template_id;
    this.template_version = data.template_version || '1';
    this.destination = data.destination;
    this.copies = data.copies || 1;
    this.data = data.data;
    this.options = data.options || {};
    this.meta = data.meta || {};
  }

  validate() {
    const errors = [];

    if (!this.template_id) {
      errors.push('template_id is required');
    }

    if (!this.destination) {
      errors.push('destination is required');
    }

    if (!this.data || typeof this.data !== 'object') {
      errors.push('data must be an object');
    }

    if (this.copies < 1 || this.copies > 10) {
      errors.push('copies must be between 1 and 10');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  get templateKey() {
    return `${this.template_id}@${this.template_version}`;
  }
}

export function createPrintJob(data) {
  return new PrintJob(data);
}

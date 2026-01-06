const { ThermalPrinter, PrinterTypes } = require('node-thermal-printer');
const config = require('../config');

class PrinterService {
  constructor() {
    this.printer = null;
    this.connected = false;
    this.initialize();
  }

  initialize() {
    try {
      this.printer = new ThermalPrinter({
        type: PrinterTypes.STAR,
        interface: config.printer.interface,
        characterSet: config.printer.characterSet,
        removeSpecialCharacters: config.printer.removeSpecialCharacters,
        lineCharacter: config.printer.lineCharacter,
        options: config.printer.options
      });
      this.connected = true;
      console.log('[Printer] Initialized successfully');
    } catch (error) {
      console.error('[Printer] Initialization failed:', error.message);
      this.connected = false;
    }
  }

  isConnected() {
    return this.connected;
  }

  async execute() {
    if (!this.connected) {
      throw new Error('Printer not connected');
    }

    try {
      await this.printer.execute();
      console.log('[Printer] Job executed successfully');
      return true;
    } catch (error) {
      console.error('[Printer] Execution failed:', error.message);
      throw error;
    }
  }

  clear() {
    if (this.printer) {
      this.printer.clear();
    }
  }

  disconnect() {
    if (this.printer) {
      this.clear();
      this.connected = false;
      console.log('[Printer] Disconnected');
    }
  }

  getPrinter() {
    if (!this.connected) {
      throw new Error('Printer not connected');
    }
    return this.printer;
  }
}

// Singleton instance
const printerService = new PrinterService();

module.exports = printerService;

module.exports = {
  // Server configuration
  server: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || '0.0.0.0'
  },

  // Printer configuration
  printer: {
    type: 'star', // star, epson, etc.
    interface: process.env.PRINTER_IP || 'tcp://10.1.10.111',
    characterSet: 'PC437_USA',
    removeSpecialCharacters: false,
    lineCharacter: '=',
    options: {
      timeout: 5000
    }
  },

  // Print job settings
  jobs: {
    maxRetries: 3,
    retryDelay: 2000, // ms
    queueEnabled: true
  }
};

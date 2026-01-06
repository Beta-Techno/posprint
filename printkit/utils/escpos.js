/**
 * ESC/POS command utilities for Star TSP100
 */

// ESC/POS commands
export const ESC = 0x1B;
export const GS = 0x1D;
export const LF = 0x0A;
export const CR = 0x0D;

export const CMD = {
  // Initialize
  INIT: [ESC, 0x40],

  // Text formatting
  BOLD_ON: [ESC, 0x45, 0x01],
  BOLD_OFF: [ESC, 0x45, 0x00],
  UNDERLINE_ON: [ESC, 0x2D, 0x01],
  UNDERLINE_OFF: [ESC, 0x2D, 0x00],
  INVERT_ON: [GS, 0x42, 0x01],
  INVERT_OFF: [GS, 0x42, 0x00],

  // Text size (width and height)
  SIZE_NORMAL: [GS, 0x21, 0x00],
  SIZE_DOUBLE_WIDTH: [GS, 0x21, 0x10],
  SIZE_DOUBLE_HEIGHT: [GS, 0x21, 0x01],
  SIZE_DOUBLE_BOTH: [GS, 0x21, 0x11],

  // Alignment
  ALIGN_LEFT: [ESC, 0x61, 0x00],
  ALIGN_CENTER: [ESC, 0x61, 0x01],
  ALIGN_RIGHT: [ESC, 0x61, 0x02],

  // Line feed
  LF: [LF],
  CRLF: [CR, LF],

  // Paper cut
  CUT_FULL: [GS, 0x56, 0x00],
  CUT_PARTIAL: [GS, 0x56, 0x01],
  CUT_FEED_FULL: [GS, 0x56, 0x41, 0x03],  // feed 3 lines then cut

  // Cash drawer
  DRAWER_KICK_PIN2: [ESC, 0x70, 0x00, 0x32, 0x32],  // pin 2, 50ms on, 50ms off
  DRAWER_KICK_PIN5: [ESC, 0x70, 0x01, 0x32, 0x32],  // pin 5

  // Barcode
  BARCODE_HEIGHT: (h) => [GS, 0x68, h],
  BARCODE_WIDTH: (w) => [GS, 0x77, w],
  BARCODE_HRI_BELOW: [GS, 0x48, 0x02],
  BARCODE_HRI_NONE: [GS, 0x48, 0x00],

  // Barcode print (CODE128)
  BARCODE_CODE128: (data) => {
    const bytes = [GS, 0x6B, 0x49, data.length];
    for (let i = 0; i < data.length; i++) {
      bytes.push(data.charCodeAt(i));
    }
    return bytes;
  },

  // Bitmap image
  BITMAP: (width, height, data) => {
    const widthBytes = Math.ceil(width / 8);
    const cmd = [GS, 0x76, 0x30, 0x00, widthBytes & 0xFF, (widthBytes >> 8) & 0xFF, height & 0xFF, (height >> 8) & 0xFF];
    return cmd.concat(Array.from(data));
  }
};

/**
 * Build a byte buffer from commands
 */
export class ByteBuffer {
  constructor() {
    this.buffer = [];
  }

  add(...bytes) {
    this.buffer.push(...bytes);
    return this;
  }

  addCmd(cmd) {
    this.buffer.push(...cmd);
    return this;
  }

  addText(text) {
    for (let i = 0; i < text.length; i++) {
      this.buffer.push(text.charCodeAt(i));
    }
    return this;
  }

  addLine(text = '') {
    if (text) this.addText(text);
    this.add(LF);
    return this;
  }

  toBuffer() {
    return Buffer.from(this.buffer);
  }
}

/**
 * Wrap text to width
 */
export function wrapText(text, width) {
  const lines = [];
  const words = text.split(' ');
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (testLine.length <= width) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }

  if (currentLine) lines.push(currentLine);
  return lines;
}

/**
 * Pad/align text
 */
export function alignText(text, width, align = 'left') {
  text = text.substring(0, width);  // truncate if too long

  if (align === 'right') {
    return text.padStart(width, ' ');
  } else if (align === 'center') {
    const padTotal = width - text.length;
    const padLeft = Math.floor(padTotal / 2);
    return text.padStart(text.length + padLeft, ' ').padEnd(width, ' ');
  } else {
    return text.padEnd(width, ' ');
  }
}

/**
 * Format a row with columns
 */
export function formatRow(cells, totalWidth) {
  const totalWeight = cells.reduce((sum, cell) => sum + cell.width, 0);
  const segments = cells.map(cell => {
    const width = Math.floor((cell.width / totalWeight) * totalWidth);
    return alignText(cell.text, width, cell.align);
  });
  return segments.join('');
}

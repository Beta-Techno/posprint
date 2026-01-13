/**
 * PNG Preview Renderer - for debugging and golden tests
 * Renders layout AST to PNG image
 */

import { createCanvas } from 'canvas';

export class PngPreviewRenderer {
  constructor(profile) {
    this.profile = profile;

    // Visual settings
    this.fontSize = 14;
    this.lineHeight = 20;
    this.padding = 20;
    this.charWidth = 8.4; // monospace width

    // Calculate canvas dimensions
    this.canvasWidth = Math.ceil(profile.paper.chars_per_line * this.charWidth) + (this.padding * 2);
    this.y = this.padding;

    this.lines = []; // Collect all lines for height calculation
  }

  async render(nodes) {
    // First pass: collect all lines to determine height
    for (const node of nodes) {
      this.renderNode(node);
    }

    // Calculate total height
    const totalHeight = this.y + this.padding;

    // Create canvas
    const canvas = createCanvas(this.canvasWidth, totalHeight);
    const ctx = canvas.getContext('2d');

    // White background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, this.canvasWidth, totalHeight);

    // Render all collected lines
    ctx.fillStyle = '#000000';
    ctx.font = `${this.fontSize}px monospace`;

    let y = this.padding;
    for (const line of this.lines) {
      if (line.type === 'text') {
        ctx.font = line.bold ? `bold ${this.fontSize}px monospace` : `${this.fontSize}px monospace`;

        let x = this.padding;
        if (line.align === 'center') {
          x = this.canvasWidth / 2 - (line.text.length * this.charWidth) / 2;
        } else if (line.align === 'right') {
          x = this.canvasWidth - this.padding - (line.text.length * this.charWidth);
        }

        if (line.invert) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(x - 2, y - this.fontSize, line.text.length * this.charWidth + 4, this.lineHeight);
          ctx.fillStyle = '#ffffff';
        } else {
          ctx.fillStyle = '#000000';
        }

        ctx.fillText(line.text, x, y);

        if (line.underline) {
          ctx.beginPath();
          ctx.moveTo(x, y + 2);
          ctx.lineTo(x + line.text.length * this.charWidth, y + 2);
          ctx.stroke();
        }

        y += this.lineHeight * (line.height || 1);
      } else if (line.type === 'gap') {
        y += this.lineHeight * line.lines;
      } else if (line.type === 'hr') {
        ctx.beginPath();
        ctx.moveTo(this.padding, y);
        ctx.lineTo(this.canvasWidth - this.padding, y);
        ctx.stroke();
        y += this.lineHeight;
      } else if (line.type === 'placeholder') {
        ctx.fillStyle = '#cccccc';
        ctx.fillRect(this.padding, y - this.fontSize, this.canvasWidth - this.padding * 2, this.lineHeight);
        ctx.fillStyle = '#000000';
        ctx.fillText(line.text, this.canvasWidth / 2 - (line.text.length * this.charWidth) / 2, y);
        y += this.lineHeight;
      }
    }

    return canvas.toBuffer('image/png');
  }

  renderNode(node) {
    switch (node.kind) {
      case 'text':
        this.renderText(node);
        break;
      case 'row':
        this.renderRow(node);
        break;
      case 'hr':
        this.renderHr(node);
        break;
      case 'gap':
      case 'feed':
        this.renderGap(node);
        break;
      case 'qr':
        this.renderPlaceholder('[QR CODE]');
        break;
      case 'barcode':
        this.renderPlaceholder('[BARCODE]');
        break;
      case 'image':
        this.renderPlaceholder('[IMAGE]');
        break;
      case 'cut':
        this.renderPlaceholder('--- CUT ---');
        break;
      case 'drawer':
        this.renderPlaceholder('[CASH DRAWER]');
        break;
    }
  }

  renderText(node) {
    const { text, style } = node;
    const lines = this.wrapText(text, this.profile.paper.chars_per_line);

    lines.forEach(line => {
      this.lines.push({
        type: 'text',
        text: line,
        align: style.align || 'left',
        bold: style.bold || false,
        underline: style.underline || false,
        invert: style.invert || false,
        height: style.height || 1
      });
      this.y += this.lineHeight * (style.height || 1);
    });
  }

  renderRow(node) {
    const totalWidth = this.profile.paper.chars_per_line;
    const totalWeight = node.cells.reduce((sum, cell) => sum + cell.width, 0);

    const segments = node.cells.map(cell => {
      const width = Math.floor((cell.width / totalWeight) * totalWidth);
      return this.alignText(cell.text, width, cell.align);
    });

    this.lines.push({
      type: 'text',
      text: segments.join(''),
      align: 'left',
      bold: false,
      underline: false,
      invert: false
    });
    this.y += this.lineHeight;
  }

  renderHr(node) {
    this.lines.push({
      type: 'hr'
    });
    this.y += this.lineHeight;
  }

  renderGap(node) {
    this.lines.push({
      type: 'gap',
      lines: node.lines
    });
    this.y += this.lineHeight * node.lines;
  }

  renderPlaceholder(text) {
    this.lines.push({
      type: 'placeholder',
      text
    });
    this.y += this.lineHeight;
  }

  wrapText(text, width) {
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

  alignText(text, width, align = 'left') {
    text = text.substring(0, width);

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
}

/**
 * Render a layout to PNG preview
 */
export async function renderToPng(nodes, profile) {
  const renderer = new PngPreviewRenderer(profile);
  return await renderer.render(nodes);
}

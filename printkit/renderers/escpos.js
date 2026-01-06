/**
 * ESC/POS renderer - converts Layout AST to ESC/POS byte stream
 */

import QRCode from 'qrcode';
import { ByteBuffer, CMD, wrapText, formatRow, alignText } from '../utils/escpos.js';

export class EscPosRenderer {
  constructor(profile) {
    this.profile = profile;
    this.buffer = new ByteBuffer();
  }

  /**
   * Render a layout AST to ESC/POS bytes
   */
  async render(nodes) {
    // Initialize printer
    this.buffer.addCmd(CMD.INIT);

    // Render each node
    for (const node of nodes) {
      await this.renderNode(node);
    }

    return this.buffer.toBuffer();
  }

  async renderNode(node) {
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
        this.renderGap(node);
        break;
      case 'feed':
        this.renderFeed(node);
        break;
      case 'qr':
        await this.renderQR(node);
        break;
      case 'barcode':
        this.renderBarcode(node);
        break;
      case 'image':
        this.renderImage(node);
        break;
      case 'cut':
        this.renderCut(node);
        break;
      case 'drawer':
        this.renderDrawer(node);
        break;
      default:
        console.warn(`Unknown node type: ${node.kind}`);
    }
  }

  renderText(node) {
    const { text, style } = node;

    // Set alignment
    if (style.align === 'center') {
      this.buffer.addCmd(CMD.ALIGN_CENTER);
    } else if (style.align === 'right') {
      this.buffer.addCmd(CMD.ALIGN_RIGHT);
    } else {
      this.buffer.addCmd(CMD.ALIGN_LEFT);
    }

    // Set text formatting
    if (style.bold) this.buffer.addCmd(CMD.BOLD_ON);
    if (style.underline) this.buffer.addCmd(CMD.UNDERLINE_ON);
    if (style.invert) this.buffer.addCmd(CMD.INVERT_ON);

    // Set text size
    if (style.width === 2 && style.height === 2) {
      this.buffer.addCmd(CMD.SIZE_DOUBLE_BOTH);
    } else if (style.width === 2) {
      this.buffer.addCmd(CMD.SIZE_DOUBLE_WIDTH);
    } else if (style.height === 2) {
      this.buffer.addCmd(CMD.SIZE_DOUBLE_HEIGHT);
    } else {
      this.buffer.addCmd(CMD.SIZE_NORMAL);
    }

    // Calculate effective width (double-width chars take 2 spaces)
    const effectiveWidth = style.width === 2
      ? Math.floor(this.profile.paper.chars_per_line / 2)
      : this.profile.paper.chars_per_line;

    // Wrap and print text
    const lines = wrapText(text, effectiveWidth);
    lines.forEach(line => this.buffer.addLine(line));

    // Reset formatting
    this.buffer.addCmd(CMD.SIZE_NORMAL);
    this.buffer.addCmd(CMD.BOLD_OFF);
    this.buffer.addCmd(CMD.UNDERLINE_OFF);
    this.buffer.addCmd(CMD.INVERT_OFF);
    this.buffer.addCmd(CMD.ALIGN_LEFT);
  }

  renderRow(node) {
    const line = formatRow(node.cells, this.profile.paper.chars_per_line);
    this.buffer.addLine(line);
  }

  renderHr(node) {
    const line = node.char.repeat(this.profile.paper.chars_per_line);
    this.buffer.addLine(line);
  }

  renderGap(node) {
    for (let i = 0; i < node.lines; i++) {
      this.buffer.addLine();
    }
  }

  renderFeed(node) {
    for (let i = 0; i < node.lines; i++) {
      this.buffer.addLine();
    }
  }

  async renderQR(node) {
    // Render QR as bitmap (since TSP100 doesn't have native QR)
    const qrSize = node.size;
    const qrData = await QRCode.toDataURL(node.data, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: qrSize * 8,
    });

    // Convert data URL to bitmap (simplified - real impl would be more robust)
    const base64 = qrData.split(',')[1];
    const buffer = Buffer.from(base64, 'base64');

    // For now, just add a placeholder text (full bitmap conversion requires canvas)
    // A production version would convert the PNG to 1-bit bitmap
    this.buffer.addCmd(CMD.ALIGN_CENTER);
    this.buffer.addLine('[QR CODE]');
    this.buffer.addLine(node.data);
    this.buffer.addCmd(CMD.ALIGN_LEFT);
  }

  renderBarcode(node) {
    // Set barcode parameters
    this.buffer.addCmd(CMD.BARCODE_HEIGHT(node.height));
    this.buffer.addCmd(CMD.BARCODE_WIDTH(2));

    if (node.hri) {
      this.buffer.addCmd(CMD.BARCODE_HRI_BELOW);
    } else {
      this.buffer.addCmd(CMD.BARCODE_HRI_NONE);
    }

    // Set alignment
    if (node.align === 'center') {
      this.buffer.addCmd(CMD.ALIGN_CENTER);
    } else if (node.align === 'right') {
      this.buffer.addCmd(CMD.ALIGN_RIGHT);
    }

    // Print barcode (CODE128 for now)
    this.buffer.addCmd(CMD.BARCODE_CODE128(node.data));
    this.buffer.addLine();

    // Reset alignment
    this.buffer.addCmd(CMD.ALIGN_LEFT);
  }

  renderImage(node) {
    // Image rendering would convert bitmap to ESC/POS format
    // Simplified placeholder for now
    this.buffer.addCmd(CMD.ALIGN_CENTER);
    this.buffer.addLine('[IMAGE]');
    this.buffer.addCmd(CMD.ALIGN_LEFT);
  }

  renderCut(node) {
    // Feed before cut
    const feedLines = this.profile.defaults.feed_before_cut || 4;
    for (let i = 0; i < feedLines; i++) {
      this.buffer.addLine();
    }

    // Cut
    if (node.partial && this.profile.capabilities.partial_cut) {
      this.buffer.addCmd(CMD.CUT_PARTIAL);
    } else {
      this.buffer.addCmd(CMD.CUT_FULL);
    }
  }

  renderDrawer(node) {
    if (!this.profile.capabilities.drawer) return;

    // Kick drawer (pin 2 is most common)
    this.buffer.addCmd(CMD.DRAWER_KICK_PIN2);
  }
}

/**
 * Render a layout to ESC/POS bytes
 */
export async function renderToEscPos(nodes, profile) {
  const renderer = new EscPosRenderer(profile);
  return await renderer.render(nodes);
}

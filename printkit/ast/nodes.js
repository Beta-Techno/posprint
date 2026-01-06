/**
 * Layout AST node types - templates produce these, renderers consume them
 */

export class TextNode {
  constructor(text, style = {}) {
    this.kind = 'text';
    this.text = String(text);
    this.style = {
      align: style.align || 'left',     // left, center, right
      bold: style.bold || false,
      underline: style.underline || false,
      invert: style.invert || false,
      width: style.width || 1,          // 1 or 2 (double width)
      height: style.height || 1,        // 1 or 2 (double height)
    };
  }
}

export class RowNode {
  constructor(cells) {
    this.kind = 'row';
    this.cells = cells.map(cell => ({
      text: String(cell.text || ''),
      align: cell.align || 'left',
      width: cell.width || 1,  // relative width (1, 2, 3, etc)
    }));
  }
}

export class HrNode {
  constructor(char = '-') {
    this.kind = 'hr';
    this.char = char;
  }
}

export class GapNode {
  constructor(lines = 1) {
    this.kind = 'gap';
    this.lines = lines;
  }
}

export class FeedNode {
  constructor(lines = 1) {
    this.kind = 'feed';
    this.lines = lines;
  }
}

export class QRNode {
  constructor(data, options = {}) {
    this.kind = 'qr';
    this.data = String(data);
    this.size = options.size || 6;  // module size
    this.align = options.align || 'center';
  }
}

export class BarcodeNode {
  constructor(type, data, options = {}) {
    this.kind = 'barcode';
    this.type = type;  // code128, code39, ean13, etc
    this.data = String(data);
    this.height = options.height || 50;
    this.align = options.align || 'center';
    this.hri = options.hri !== false;  // human readable interpretation
  }
}

export class ImageNode {
  constructor(buffer, options = {}) {
    this.kind = 'image';
    this.buffer = buffer;  // bitmap data
    this.width = options.width;
    this.height = options.height;
    this.align = options.align || 'center';
  }
}

export class CutNode {
  constructor(partial = false) {
    this.kind = 'cut';
    this.partial = partial;
  }
}

export class DrawerNode {
  constructor(pin = 0, on_ms = 100, off_ms = 100) {
    this.kind = 'drawer';
    this.pin = pin;  // 0 or 1
    this.on_ms = on_ms;
    this.off_ms = off_ms;
  }
}

// Convenience builders (the DSL)
export const text = (t, style) => new TextNode(t, style);
export const row = (cells) => new RowNode(cells);
export const hr = (char) => new HrNode(char);
export const gap = (lines) => new GapNode(lines);
export const feed = (lines) => new FeedNode(lines);
export const qr = (data, options) => new QRNode(data, options);
export const barcode = (type, data, options) => new BarcodeNode(type, data, options);
export const image = (buffer, options) => new ImageNode(buffer, options);
export const cut = (partial) => new CutNode(partial);
export const drawer = (pin, on_ms, off_ms) => new DrawerNode(pin, on_ms, off_ms);

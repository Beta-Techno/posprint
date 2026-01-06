/**
 * Star TSP100 printer profile (80mm paper, ESC/POS mode)
 */

export const TSP100_80MM = {
  id: 'tsp100_80mm',
  name: 'Star TSP100 (80mm)',

  // Paper dimensions
  paper: {
    width_mm: 80,
    printable_width_mm: 72,
    chars_per_line: 48,  // at normal width
    dots_per_line: 576,  // 8 dots/mm * 72mm
  },

  // Capabilities
  capabilities: {
    cut: true,
    partial_cut: true,
    drawer: true,
    bold: true,
    underline: true,
    double_width: true,
    double_height: true,
    invert: true,
    qr_native: false,  // render QR as bitmap instead
    barcode_native: true,
  },

  // Encoding
  encoding: {
    charset: 'ascii',  // keep it simple initially
    codepage: 0,       // PC437
  },

  // Defaults
  defaults: {
    line_spacing: 30,  // ESC/POS default
    cut_after_print: true,
    feed_before_cut: 4,
  },

  // Physical limits
  limits: {
    max_image_width: 576,
    max_line_length: 48,
  }
};

export const TSP100_58MM = {
  ...TSP100_80MM,
  id: 'tsp100_58mm',
  name: 'Star TSP100 (58mm)',
  paper: {
    width_mm: 58,
    printable_width_mm: 52,
    chars_per_line: 32,
    dots_per_line: 416,
  },
  limits: {
    max_image_width: 416,
    max_line_length: 32,
  }
};

export default TSP100_80MM;

# POSPrint

Production-grade thermal receipt printing platform using ESC/POS and CUPS.

## Architecture

```
Apps → Print Gateway → CUPS → Star TSP100
       (templates)    (queue)  (printer)
```

**What this system does:**
- Apps submit `PrintJob` (template + data) via HTTP API
- Gateway validates, renders ESC/POS bytes, submits to CUPS
- CUPS handles queueing, retries, delivery to printer

**What you own:**
- Templates (receipt layouts)
- Rendering logic (AST → ESC/POS bytes)
- Print gateway service

**What CUPS owns:**
- Job queue & persistence
- Printer transport (USB/network)
- Retries & error handling

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure CUPS queue

The system expects a CUPS queue named `StarTSP100_Test` pointing to your printer:

```bash
# Already created at socket://10.1.10.111:9100
lpstat -p StarTSP100_Test
```

### 3. Start the gateway

```bash
npm start
```

Server will run at `http://localhost:3000`.

### 4. Print a test page

```bash
node examples/print-test.js
```

### 5. Print a receipt

```bash
node examples/print-receipt.js
```

## API

### POST /print

Submit a print job.

**Request:**
```json
{
  "request_id": "uuid",
  "template_id": "receipt",
  "template_version": "1",
  "destination": "default",
  "data": {
    "store_name": "My Store",
    "items": [
      {"qty": 2, "name": "Coffee", "price": 4.50}
    ],
    "total": 9.00
  }
}
```

**Response:**
```json
{
  "success": true,
  "request_id": "uuid",
  "cups_job_id": "StarTSP100_Test-123",
  "template": "receipt@1",
  "destination": "default",
  "cups_queue": "StarTSP100_Test",
  "bytes_length": 2048,
  "bytes_sha256": "abc123...",
  "render_ms": 45
}
```

### GET /health

Health check.

### GET /templates

List available templates and destinations.

## Templates

### receipt@1

Standard POS receipt with items, totals, payment info.

**Required fields:**
- `items` - Array of {qty, name, price}
- `total` - Total amount

**Optional fields:**
- `store_name`, `store_address`, `store_phone`
- `order_id`, `cashier`, `date`
- `subtotal`, `tax`, `discount`
- `payment_method`, `amount_paid`, `change`
- `footer_message`, `footer_message_2`

### test@1

Printer validation test page. No data required.

## Project Structure

```
posprint/
├── printkit/              # Core library
│   ├── schema/            # PrintJob contract
│   ├── ast/               # Layout AST nodes
│   ├── templates/         # Template implementations
│   ├── renderers/         # ESC/POS renderer
│   ├── profiles/          # Printer profiles (TSP100)
│   └── utils/             # ESC/POS commands, CUPS utils
├── gateway/               # HTTP service
│   ├── server.js          # Express app
│   └── config.js          # Configuration
├── fixtures/              # Test data
├── examples/              # Usage examples
└── package.json
```

## Configuration

Edit `gateway/config.js` to customize:

- Server port
- Destination mapping (logical names → CUPS queues)
- Allowed templates
- Security settings

## Printer Setup

**Star TSP100 must be configured:**
1. Set to **ESC/POS emulation mode** (use Star Configuration Utility)
2. Enable **ESC/POS Routing / Print Job Routing**
3. Network: accessible at 10.1.10.111:9100

## Development

### Adding a new template

1. Create template function in `printkit/templates/your-template-v1.js`
2. Register it in `printkit/templates/index.js`
3. Add to allowed list in `gateway/config.js`
4. Create fixture in `fixtures/`

Templates use layout primitives:

```javascript
import { text, row, hr, gap, qr, barcode, cut } from '../ast/nodes.js';

export function myTemplate(data, profile) {
  return [
    text('Header', { align: 'center', bold: true }),
    hr(),
    row([
      { text: 'Col1', align: 'left', width: 1 },
      { text: 'Col2', align: 'right', width: 1 }
    ]),
    gap(2),
    cut()
  ];
}
```

### Rendering pipeline

```
Template → Layout AST → ESC/POS Bytes → CUPS → Printer
```

1. Template function produces AST (array of nodes)
2. ESC/POS renderer converts AST to byte stream
3. Gateway submits bytes to CUPS with `-o raw`
4. CUPS queues and delivers to printer

## Production Considerations

**Before production:**
- [ ] Add authentication to gateway
- [ ] Set up monitoring (CUPS queue status, job failures)
- [ ] Configure proper logging/metrics
- [ ] Add rate limiting
- [ ] Set up idempotency cleanup job
- [ ] Review security: no raw bytes from callers, allowlist templates

**Current state:**
- ✅ Template versioning
- ✅ Printer profiles
- ✅ ESC/POS rendering
- ✅ CUPS integration
- ✅ Basic idempotency
- ⚠️ No auth (add before exposing externally)
- ⚠️ In-memory idempotency store (use Redis for multi-instance)

## License

MIT

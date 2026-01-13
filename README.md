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

## Features

### Core
✅ **ESC/POS Rendering** - Native printer bytes (not PDF)
✅ **CUPS Integration** - Reliable job queuing
✅ **Template System** - Versioned, testable templates
✅ **Printer Profiles** - Support 58mm/80mm paper

### Production
✅ **Authentication** - API key protection
✅ **Redis Idempotency** - Multi-instance support
✅ **Rate Limiting** - Prevent abuse
✅ **Prometheus Metrics** - Full observability
✅ **Queue Monitoring** - Health checks
✅ **Structured Logging** - JSON logs
✅ **PNG Preview** - Debug templates visually

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure CUPS queue

```bash
# Create queue for Star TSP100
sudo lpadmin -p StarTSP100_Test \
  -v socket://10.1.10.111:9100 \
  -E

# Verify
lpstat -p StarTSP100_Test
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env if needed
```

### 4. Start the gateway

```bash
npm start
```

Server runs at `http://localhost:3000`.

### 5. Print a test

```bash
curl -X POST http://localhost:3000/print \
  -H "Content-Type: application/json" \
  -d @fixtures/print-job-receipt.json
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
  "copies": 1,
  "idempotency_key": "order-123",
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
  "cups_job_id": "StarTSP100_Test-76",
  "template": "receipt@1",
  "bytes_length": 1257,
  "bytes_sha256": "f26a4f...",
  "render_ms": 22
}
```

### POST /preview/:template

Preview a template as PNG (for debugging).

```bash
curl -X POST http://localhost:3000/preview/receipt \
  -H "Content-Type: application/json" \
  -d @fixtures/receipt-sample.json \
  --output preview.png
```

### GET /health

Health check with queue status.

```json
{
  "status": "healthy",
  "uptime": 123.45,
  "queues": {
    "StarTSP100_Test": {
      "available": true,
      "lastCheck": "2026-01-05T19:00:00Z"
    }
  }
}
```

### GET /metrics

Prometheus metrics.

```
posprint_jobs_total{template="receipt@1",status="success"} 42
posprint_job_duration_ms_sum{template="receipt@1"} 1234
posprint_queue_status{queue="StarTSP100_Test"} 1
```

### GET /templates

List available templates and destinations.

## Templates

### receipt@1

Standard POS receipt.

**Required:** `items`, `total`
**Optional:** `store_name`, `store_address`, `store_phone`, `order_id`, `cashier`, `date`, `subtotal`, `tax`, `discount`, `payment_method`, `amount_paid`, `change`, `footer_message`

### test@1

Printer validation test page. No data required.

## Configuration

Edit `.env` or set environment variables:

```env
# Server
PORT=3000
HOST=0.0.0.0

# Authentication
AUTH_ENABLED=false
API_KEYS=your-key-here,another-key

# Redis (for multi-instance)
REDIS_URL=memory  # or redis://localhost:6379

# Logging
LOG_JSON=false
LOG_LEVEL=info

# Rate Limiting
RATE_LIMIT_ENABLED=true
RATE_LIMIT_WINDOW=60000  # 1 minute
RATE_LIMIT_MAX=100       # requests per window

# Monitoring
MONITORING_ENABLED=true
MONITOR_INTERVAL=30000   # 30 seconds
```

See `.env.example` for full options.

## Project Structure

```
posprint/
├── printkit/              # Core library
│   ├── schema/            # PrintJob contract
│   ├── ast/               # Layout primitives
│   ├── templates/         # receipt@1, test@1
│   ├── renderers/         # ESC/POS, PNG preview
│   ├── profiles/          # TSP100 80mm/58mm
│   └── utils/             # ESC/POS commands, CUPS
├── gateway/               # HTTP service
│   ├── server.js          # Express app
│   ├── config.js          # Configuration
│   ├── idempotency.js     # Redis/in-memory store
│   ├── auth.js            # API key auth
│   ├── metrics.js         # Prometheus
│   ├── logger.js          # Structured logging
│   └── queue-monitor.js   # CUPS health checks
├── fixtures/              # Test data
├── examples/              # Usage examples
└── PRODUCTION.md          # Deployment guide
```

## Development

### Adding a new template

1. Create template in `printkit/templates/my-template-v1.js`:

```javascript
import { text, row, hr, gap, cut } from '../ast/nodes.js';

export function myTemplateV1(data, profile) {
  return [
    text('HEADER', { align: 'center', bold: true }),
    hr(),
    row([
      { text: 'Label', align: 'left', width: 1 },
      { text: data.value, align: 'right', width: 1 }
    ]),
    gap(2),
    cut()
  ];
}
```

2. Register in `printkit/templates/index.js`
3. Add to `CONFIG.allowedTemplates` in `gateway/config.js`
4. Create fixture in `fixtures/`

### Layout Primitives

```javascript
text(str, {align, bold, underline, invert, width, height})
row([{text, align, width}, ...])
hr(char)
gap(lines)
feed(lines)
qr(data, {size, align})
barcode(type, data, {height, align, hri})
image(buffer, {width, height, align})
cut(partial)
drawer(pin, on_ms, off_ms)
```

## Production Deployment

See [PRODUCTION.md](PRODUCTION.md) for full deployment guide.

**Quick checklist:**
- [ ] Enable authentication (`AUTH_ENABLED=true`)
- [ ] Use Redis for multi-instance (`REDIS_URL=redis://...`)
- [ ] Enable TLS (via nginx/caddy)
- [ ] Set up monitoring (Prometheus + Grafana)
- [ ] Configure alerts (queue down, high error rate)
- [ ] Log shipping (JSON logs to ELK/Loki)

## Monitoring

### Metrics

```bash
# Scrape metrics
curl http://localhost:3000/metrics
```

**Key metrics:**
- `posprint_jobs_total` - Jobs by template/status
- `posprint_job_duration_ms` - Processing latency
- `posprint_job_bytes` - Job sizes
- `posprint_queue_status` - Queue health (1=up, 0=down)
- `posprint_idempotency_hits_total` - Cache hits

### Alerts

Recommended Prometheus alerts:

```yaml
- alert: PrintQueueDown
  expr: posprint_queue_status == 0
  for: 5m

- alert: HighPrintErrorRate
  expr: rate(posprint_jobs_total{status="error"}[5m]) > 0.05

- alert: SlowPrintJobs
  expr: histogram_quantile(0.95, posprint_job_duration_ms) > 1000
```

## Security

**Default (development):**
- ❌ No authentication
- ✅ Rate limiting (100 req/min)
- ✅ Idempotency (in-memory)

**Production:**
- ✅ API key authentication
- ✅ Redis idempotency
- ✅ TLS/HTTPS
- ✅ Restricted access to `/metrics`

## Performance

**Typical:**
- Render time: 15-30ms per receipt
- Throughput: 200-500 req/s (single instance)
- Memory: 50-100MB
- CPU: <5% idle, <25% under load

**Scaling:**
- Horizontal: Add instances + Redis
- Vertical: 1 vCPU handles ~50 req/s

## Star TSP100 Setup

**Required configuration:**
1. Set printer to **ESC/POS emulation mode**
2. Enable **ESC/POS Routing / Print Job Routing**
3. Network: Accessible at `IP:9100`

Use Star Configuration Utility (Windows/macOS) to configure.

## Troubleshooting

### Printer not printing

```bash
# Check queue
lpstat -p StarTSP100_Test -l

# Check recent jobs
lpstat -W completed -o

# Test direct
echo "test" | lp -d StarTSP100_Test -o raw
```

### Gateway errors

```bash
# Check health
curl http://localhost:3000/health

# View logs
# (JSON format if LOG_JSON=true)
```

### Idempotency not working

- Ensure same `idempotency_key` on retries
- Check Redis connection (`REDIS_URL`)
- Verify TTL hasn't expired (default 5 min)

## License

MIT

## Support

- 📖 Docs: See [PRODUCTION.md](PRODUCTION.md)
- 🐛 Issues: File on GitHub
- 💬 Questions: Check examples in `examples/`

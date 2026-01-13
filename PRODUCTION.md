# Production Deployment Guide

This guide covers deploying POSPrint in a production environment.

## Prerequisites

- Node.js 18+ (LTS)
- CUPS installed and configured
- (Optional) Redis for multi-instance deployments
- (Optional) Reverse proxy (nginx/caddy) for TLS

## Architecture

### Single Instance (Simple)

```
Internet → [Nginx/TLS] → POSPrint Gateway → CUPS → Printer(s)
                         (in-memory)
```

**Good for:**
- Single location
- Low-moderate volume
- Internal network only

### Multi-Instance (Scalable)

```
Internet → [Load Balancer] → POSPrint #1 ┐
                          ├─ POSPrint #2 ├→ Redis → CUPS → Printer(s)
                          └─ POSPrint #3 ┘
```

**Good for:**
- Multiple locations
- High volume
- High availability required

## Step 1: System Setup

### Install Dependencies

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install CUPS
sudo apt install -y cups

# Install Redis (if using multi-instance)
sudo apt install -y redis-server
```

### Configure CUPS

```bash
# Add printer queue
sudo lpadmin -p StarTSP100_Main \
  -v socket://10.1.10.111:9100 \
  -E

# Verify
lpstat -p StarTSP100_Main

# Lock down CUPS (listen on localhost only)
sudo cupsctl --no-remote-any
sudo cupsctl --share-printers=no
```

## Step 2: Deploy POSPrint

### Clone and Install

```bash
# Create app user
sudo useradd -m -s /bin/bash posprint
sudo su - posprint

# Clone repo
git clone <your-repo> /home/posprint/app
cd /home/posprint/app

# Install dependencies
npm ci --production
```

### Configure Environment

```bash
# Copy example config
cp .env.example .env

# Edit configuration
nano .env
```

**Minimum production config:**

```env
# Server
PORT=3000
HOST=127.0.0.1  # localhost only (nginx will proxy)

# Auth - REQUIRED for production
AUTH_ENABLED=true
API_KEYS=your-secret-api-key-here

# Redis - Use if multi-instance
REDIS_URL=redis://localhost:6379

# Logging - JSON for log aggregation
LOG_JSON=true
LOG_LEVEL=info

# Rate Limiting - Adjust based on volume
RATE_LIMIT_ENABLED=true
RATE_LIMIT_WINDOW=60000
RATE_LIMIT_MAX=100

# Monitoring
MONITORING_ENABLED=true
MONITOR_INTERVAL=30000
```

## Step 3: Process Management

### Using systemd

Create `/etc/systemd/system/posprint.service`:

```ini
[Unit]
Description=POSPrint Gateway
After=network.target cups.service redis.service

[Service]
Type=simple
User=posprint
WorkingDirectory=/home/posprint/app
ExecStart=/usr/bin/node gateway/server.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

# Load environment
EnvironmentFile=/home/posprint/app/.env

# Security hardening
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/home/posprint/app

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable posprint
sudo systemctl start posprint
sudo systemctl status posprint

# View logs
sudo journalctl -u posprint -f
```

## Step 4: Reverse Proxy (nginx)

### Install nginx

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
```

### Configure nginx

Create `/etc/nginx/sites-available/posprint`:

```nginx
upstream posprint {
    server 127.0.0.1:3000;
    keepalive 32;
}

server {
    listen 80;
    server_name print.yourdomain.com;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name print.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/print.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/print.yourdomain.com/privkey.pem;

    # Security headers
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;

    # Increase timeouts for long-running print jobs
    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
    proxy_read_timeout 60s;

    location / {
        proxy_pass http://posprint;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Health check (no auth required)
    location /health {
        proxy_pass http://posprint;
        access_log off;
    }

    # Metrics (restrict to monitoring IPs)
    location /metrics {
        allow 10.0.0.0/8;    # Internal network
        deny all;
        proxy_pass http://posprint;
    }
}
```

Enable site:

```bash
sudo ln -s /etc/nginx/sites-available/posprint /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Get TLS cert
sudo certbot --nginx -d print.yourdomain.com
```

## Step 5: Monitoring

### Prometheus Scraping

Add to Prometheus config:

```yaml
scrape_configs:
  - job_name: 'posprint'
    static_configs:
      - targets: ['print.yourdomain.com:443']
    scheme: https
    metrics_path: /metrics
    basic_auth:
      username: monitoring
      password: <password>
```

### Grafana Dashboard

Import metrics:
- `posprint_jobs_total` - Total jobs by template/status
- `posprint_job_duration_ms` - Job processing time
- `posprint_queue_status` - CUPS queue health
- `posprint_idempotency_hits_total` - Cache hits

### Alerts

Recommended alerts:
- Queue down for > 5 minutes
- Job error rate > 5%
- P95 latency > 1000ms

## Step 6: Security Checklist

- [ ] `AUTH_ENABLED=true` with strong API keys
- [ ] TLS/HTTPS enabled
- [ ] CUPS listening on localhost only
- [ ] Firewall rules (block port 3000 externally)
- [ ] Rate limiting enabled
- [ ] Log shipping configured
- [ ] Monitoring/alerting active
- [ ] Regular security updates

## Step 7: Backup & Disaster Recovery

### What to Backup

1. Configuration: `/home/posprint/app/.env`
2. CUPS queues: `sudo tar -czf cups-config.tar.gz /etc/cups/`
3. Redis data (if using): `redis-cli --rdb /backup/dump.rdb`

### Restore Procedure

```bash
# Restore config
cp .env.backup /home/posprint/app/.env

# Restore CUPS
sudo tar -xzf cups-config.tar.gz -C /
sudo systemctl restart cups

# Restart service
sudo systemctl restart posprint
```

## Step 8: Scaling

### Horizontal Scaling

1. Deploy multiple gateway instances
2. Use Redis for idempotency (not in-memory)
3. Load balance with nginx/HAProxy
4. Share CUPS server or use PrintNode for distributed printing

### Vertical Scaling

POSPrint is lightweight:
- 1 vCPU, 512MB RAM handles ~50 req/s
- 2 vCPU, 1GB RAM handles ~200 req/s

## Troubleshooting

### Printer not printing

```bash
# Check queue status
lpstat -p StarTSP100_Main -l

# Check recent jobs
lpstat -W completed -o

# Check CUPS logs
sudo tail -f /var/log/cups/error_log

# Test raw printing
echo "test" | lp -d StarTSP100_Main
```

### Gateway errors

```bash
# Check service status
sudo systemctl status posprint

# View logs
sudo journalctl -u posprint -n 100 --no-pager

# Check connectivity
curl http://localhost:3000/health
```

### Redis connection issues

```bash
# Check Redis
redis-cli ping

# Test connection
redis-cli -u $REDIS_URL ping
```

## Performance Tuning

### Node.js

```bash
# Increase file descriptors
ulimit -n 65535

# Set NODE_ENV
export NODE_ENV=production
```

### CUPS

```bash
# Increase job history limit
sudo cupsctl MaxJobs=1000

# Reduce log level in production
sudo cupsctl LogLevel=warn
```

### Redis

```bash
# Set max memory
redis-cli CONFIG SET maxmemory 256mb
redis-cli CONFIG SET maxmemory-policy allkeys-lru
```

## Cost Estimate (AWS)

**Single instance:**
- EC2 t3.small (2 vCPU, 2GB): $15/mo
- No Redis needed: $0
- Total: ~$15/mo

**Multi-instance:**
- 3x EC2 t3.small: $45/mo
- ElastiCache Redis t3.micro: $12/mo
- ALB: $16/mo
- Total: ~$73/mo

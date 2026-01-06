#!/bin/bash
# Example curl commands for POSPrint API

SERVER="http://localhost:3000"

echo "=== POSPrint API Examples ==="
echo ""

# Health check
echo "1. Health Check"
echo "curl $SERVER/health"
curl -s $SERVER/health | json_pp
echo ""
echo ""

# Test print
echo "2. Test Print"
echo "curl -X POST $SERVER/print/test"
curl -s -X POST $SERVER/print/test | json_pp
echo ""
echo ""

# Receipt
echo "3. Receipt"
cat <<'EOF'
curl -X POST $SERVER/print/receipt \
  -H "Content-Type: application/json" \
  -d '{
    "storeName": "My Store",
    "items": [
      {"name": "Coffee", "price": 4.50, "qty": 2},
      {"name": "Muffin", "price": 3.00}
    ],
    "total": 12.00
  }'
EOF

curl -s -X POST $SERVER/print/receipt \
  -H "Content-Type: application/json" \
  -d '{
    "storeName": "My Store",
    "items": [
      {"name": "Coffee", "price": 4.50, "qty": 2},
      {"name": "Muffin", "price": 3.00}
    ],
    "total": 12.00
  }' | json_pp
echo ""
echo ""

# Label
echo "4. Label"
cat <<'EOF'
curl -X POST $SERVER/print/label \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Product ABC-123",
    "barcode": "123456789"
  }'
EOF

curl -s -X POST $SERVER/print/label \
  -H "Content-Type: application/json" \
  -d '{"text": "Product ABC-123", "barcode": "123456789"}' | json_pp
echo ""
echo ""

# Custom
echo "5. Custom Print"
cat <<'EOF'
curl -X POST $SERVER/print/custom \
  -H "Content-Type: application/json" \
  -d '{
    "lines": [
      {"text": "DAILY REPORT", "align": "center", "bold": true, "size": 2},
      "",
      {"text": "Date: 2024-01-05", "align": "left"},
      {"text": "Total Sales: $1,234.56", "align": "left"},
      {"text": "Transactions: 42", "align": "left"}
    ]
  }'
EOF

curl -s -X POST $SERVER/print/custom \
  -H "Content-Type: application/json" \
  -d '{
    "lines": [
      {"text": "DAILY REPORT", "align": "center", "bold": true, "size": 2},
      "",
      {"text": "Date: 2024-01-05", "align": "left"},
      {"text": "Total Sales: $1,234.56", "align": "left"},
      {"text": "Transactions: 42", "align": "left"}
    ]
  }' | json_pp
echo ""

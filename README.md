# POSPrint

Universal print server for Star TSP 100 thermal receipt printer.

## Intent

This project provides a centralized printing service that allows multiple applications, devices, and platforms to print to a Star TSP 100 printer through a simple HTTP API.

### Problem It Solves

- Multiple applications need to print different types of documents (receipts, labels, reports, etc.)
- Different devices (web apps, mobile, desktop, CLI tools) need to access the same printer
- Direct printer integration is complex and duplicates code across applications
- Printer configuration and error handling should be centralized

### Solution

A lightweight Node.js print server that:
- Exposes a REST API for submitting print jobs
- Manages printer communication and error handling
- Supports multiple print templates for different use cases
- Queues jobs and handles printer state
- Works with any client that can make HTTP requests

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Web App   │     │  Mobile App │     │ Desktop App │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       └───────────────────┴───────────────────┘
                           │
                    HTTP POST /print
                           │
                  ┌────────▼────────┐
                  │  POSPrint Server│
                  │  (This Service) │
                  └────────┬────────┘
                           │
                      TCP/ESC-POS
                           │
                  ┌────────▼────────┐
                  │  Star TSP 100   │
                  │   10.1.10.41    │
                  └─────────────────┘
```

## Features

- RESTful API for print job submission
- Template-based printing (receipts, labels, reports, custom)
- Support for all Star TSP 100 capabilities
- Error handling and logging
- Job queue management
- Network printer communication (TCP/IP)

## Use Cases

- Point of sale receipts
- Return receipts
- Inventory labels
- Kitchen tickets
- Daily reports
- Custom formatted documents

## Quick Start

```bash
# Install dependencies
npm install

# Configure printer IP (default: 10.1.10.41)
# Edit src/config.js if needed

# Start the server
npm start

# Print a test receipt
curl -X POST http://localhost:3000/print/receipt \
  -H "Content-Type: application/json" \
  -d '{"items": [{"name": "Test Item", "price": 10.00}], "total": 10.00}'
```

## API Endpoints

Coming soon - templates and endpoints will be defined in the implementation phase.

## Tech Stack

- **Node.js** - Runtime
- **Express** - HTTP server
- **node-thermal-printer** - Printer communication library
- **ESC/POS & StarPRNT** - Printer command protocols

## Project Status

Initial setup - core implementation in progress.

#!/usr/bin/env python3
"""
Example: Print from Python
Usage: python3 examples/python-example.py
"""

import requests
import json
from datetime import datetime

SERVER_URL = 'http://localhost:3000'

def print_receipt():
    """Print a receipt example"""
    receipt = {
        'storeName': 'Python Store',
        'date': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        'items': [
            {'name': 'Widget A', 'price': 15.99, 'qty': 3},
            {'name': 'Widget B', 'price': 24.50, 'qty': 1},
            {'name': 'Widget C', 'price': 8.75, 'qty': 2}
        ],
        'total': 90.47
    }

    response = requests.post(
        f'{SERVER_URL}/print/receipt',
        json=receipt
    )
    print('Receipt:', response.json())

def print_label():
    """Print a label example"""
    label = {
        'text': 'SHELF-B-042',
        'barcode': '9876543210'
    }

    response = requests.post(
        f'{SERVER_URL}/print/label',
        json=label
    )
    print('Label:', response.json())

def print_report():
    """Print a custom report"""
    report = {
        'lines': [
            {'text': 'INVENTORY REPORT', 'align': 'center', 'bold': True, 'size': 2},
            '',
            {'text': f'Generated: {datetime.now().strftime("%Y-%m-%d %H:%M")}', 'align': 'center'},
            {'text': '=' * 40, 'align': 'center'},
            '',
            'Low Stock Items:',
            '  - Widget A: 5 units',
            '  - Widget B: 2 units',
            '  - Widget C: 8 units',
            '',
            {'text': 'Action Required', 'bold': True},
            'Please reorder items below 10 units'
        ]
    }

    response = requests.post(
        f'{SERVER_URL}/print/custom',
        json=report
    )
    print('Report:', response.json())

if __name__ == '__main__':
    print('POSPrint Python Examples\n')

    # Check server health
    try:
        health = requests.get(f'{SERVER_URL}/health')
        print('Server status:', health.json())
        print()
    except requests.exceptions.ConnectionError:
        print(f'Error: Cannot connect to {SERVER_URL}')
        print('Make sure the POSPrint server is running')
        exit(1)

    # Run examples
    print('\n1. Printing receipt...')
    print_receipt()

    print('\n2. Printing label...')
    print_label()

    print('\n3. Printing report...')
    print_report()

    print('\nDone!')

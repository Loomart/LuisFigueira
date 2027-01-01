#!/usr/bin/env python3
"""Works out a quote. Usage: quote.py job.csv prices.csv TAX_PERCENT

job.csv:    code,quantity         (header)
prices.csv: code,what,unit,price  (header; price without tax, 1234.56)
"""
import csv
import sys
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation


def read(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return [[cell.strip() for cell in row] for row in list(csv.reader(f))[1:] if row]


def money(value):
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    prices = {row[0]: row[1:] for row in read(sys.argv[2])}
    subtotal = Decimal()
    for row in read(sys.argv[1]):
        try:
            what, unit, price = prices[row[0]]
            quantity = Decimal(row[1])
            line = money(quantity * Decimal(price))
        except (KeyError, IndexError, ValueError, InvalidOperation):
            print(f"NO PRICE OR BAD LINE: {','.join(row)}")
            continue
        subtotal += line
        print(f"{what}\t{quantity} {unit} x {price}\t{line}")
    tax = money(subtotal * Decimal(sys.argv[3]) / 100)
    print(f"\nSUBTOTAL\t{subtotal:.2f}\nTAX {sys.argv[3]}%\t{tax}\nTOTAL\t{subtotal + tax:.2f}")


if __name__ == "__main__":
    main()

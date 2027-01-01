#!/usr/bin/env python3
"""Lists unpaid invoices that are overdue. Usage: invoices.py invoices.csv

invoices.csv: number,client,due,amount,paid   (header; due YYYY-MM-DD, amount 1234.56, paid yes or empty)
"""
import csv
import sys
from datetime import date
from decimal import Decimal, InvalidOperation


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    late, pending, skipped = [], Decimal(), []
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
        for row in list(csv.reader(f))[1:]:
            if not row:
                continue
            try:
                number, client, due, amount = row[0], row[1], date.fromisoformat(row[2].strip()), Decimal(row[3])
            except (IndexError, ValueError, InvalidOperation):
                skipped.append(",".join(row))
                continue
            if len(row) > 4 and row[4].strip():
                continue
            pending += amount
            days = (date.today() - due).days
            if days > 0:
                late.append((days, amount, f"{number}\t{client}\t{amount:.2f}\t{days} days late"))
    print("OVERDUE", *([line for *_, line in sorted(late, reverse=True)] or ["none"]), sep="\n")
    print(f"\nTOTAL OVERDUE\t{sum((a for _, a, _ in late), Decimal()):.2f}\nTOTAL UNPAID\t{pending:.2f}")
    for line in skipped:
        print(f"SKIPPED: {line}")


if __name__ == "__main__":
    main()

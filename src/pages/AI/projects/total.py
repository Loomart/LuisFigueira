#!/usr/bin/env python3
"""Adds up a column by group. Usage: total.py data.csv GROUP VALUE [TIMES]

GROUP, VALUE and TIMES are column names from the header. With TIMES, each row counts
VALUE x TIMES (for example, price x quantity). Numbers are written 1234.56.
"""
import csv
import sys
from collections import defaultdict
from decimal import Decimal, InvalidOperation


def main():
    if len(sys.argv) not in (4, 5):
        sys.exit(__doc__)
    path, group, *values = sys.argv[1:]
    totals, skipped = defaultdict(Decimal), []
    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = csv.DictReader(f)
        missing = [name for name in (group, *values) if name not in (rows.fieldnames or [])]
        if missing:
            sys.exit(f"NO SUCH COLUMN: {', '.join(missing)}")
        for number, row in enumerate(rows, 2):
            try:
                amount = Decimal(1)
                for name in values:
                    amount *= Decimal(row[name].strip())
            except (AttributeError, InvalidOperation):
                skipped.append(number)
                continue
            totals[row[group].strip() or "?"] += amount
    for name, total in sorted(totals.items(), key=lambda item: -item[1]):
        print(f"{name}\t{total:.2f}")
    print(f"TOTAL\t{sum(totals.values(), Decimal()):.2f}")
    if skipped:
        print("SKIPPED LINES:", *skipped)


if __name__ == "__main__":
    main()

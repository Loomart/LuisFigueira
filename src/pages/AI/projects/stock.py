#!/usr/bin/env python3
"""Lists what to reorder. Usage: stock.py stock.csv [days]

stock.csv: product,units,sold_30_days,delivery_days   (header)
A product is listed when it would run out before a new delivery arrives plus a week.
The suggested order covers the delivery time plus [days] of sales (30 by default).
"""
import csv
import math
import sys

MARGIN = 7


def main():
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    cover = int(sys.argv[2]) if len(sys.argv) == 3 else 30
    low, still, skipped = [], [], []
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
        for row in list(csv.reader(f))[1:]:
            if not row:
                continue
            try:
                name, units, sold, delivery = row[0], int(row[1]), int(row[2]), int(row[3])
            except (IndexError, ValueError):
                skipped.append(",".join(row))
                continue
            if sold <= 0:
                if units > 0:
                    still.append(f"{name}\t{units}")
                continue
            left = units * 30 // sold
            if left <= delivery + MARGIN:
                order = math.ceil(sold * (delivery + cover) / 30) - units
                low.append((left, f"{name}\t{left} days left\torder {max(order, 0)}"))
    print("REORDER", *([line for _, line in sorted(low)] or ["nothing"]), sep="\n")
    if still:
        print("\nNO SALES IN 30 DAYS", *still, sep="\n")
    for line in skipped:
        print(f"SKIPPED: {line}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Adds up the ingredients for a day's orders. Usage: bake.py orders.csv recipes.csv

orders.csv:  product,units                         (header; repeated products add up)
recipes.csv: product,ingredient,quantity,unit      (header; quantity for ONE unit)
"""
import csv
import sys
from collections import defaultdict
from decimal import Decimal, InvalidOperation


def read(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return [[cell.strip() for cell in row] for row in list(csv.reader(f))[1:] if row]


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    orders, recipes, total, skipped = defaultdict(int), defaultdict(list), defaultdict(Decimal), []
    for row in read(sys.argv[2]):
        try:
            recipes[row[0].lower()].append((row[1], Decimal(row[2]), row[3]))
        except (IndexError, InvalidOperation):
            skipped.append(",".join(row))
    for row in read(sys.argv[1]):
        try:
            units = int(row[1])
            orders[row[0].lower()] += units
        except (IndexError, ValueError):
            skipped.append(",".join(row))
    print("TO BAKE")
    for product, units in orders.items():
        print(f"{product}\t{units}" + ("" if product in recipes else "\tNO RECIPE"))
        for ingredient, quantity, unit in recipes.get(product, []):
            total[ingredient, unit] += quantity * units
    print("\nINGREDIENTS")
    for (ingredient, unit), quantity in total.items():
        big = {"g": "kg", "ml": "l"}.get(unit)
        if big and quantity >= 1000:
            quantity, unit = quantity / 1000, big
        print(f"{ingredient}\t{quantity.normalize():f} {unit}")
    for line in skipped:
        print(f"SKIPPED: {line}")


if __name__ == "__main__":
    main()

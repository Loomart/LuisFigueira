#!/usr/bin/env python3
"""Adds up expenses by category. Usage: expenses.py expenses.csv categories.csv

expenses.csv:   date,description,amount   (header; expenses are negative)
categories.csv: word,category             (header; the first word found wins)
Both files can use commas or semicolons. Amounts can be 1234.56 or 1.234,56.
"""
import csv
import sys
from collections import defaultdict
from decimal import Decimal, InvalidOperation


def read(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        header = f.readline()
        return [row for row in csv.reader(f, delimiter=";" if ";" in header else ",") if row]


def amount(text):
    text = text.replace("€", "").replace(" ", "").replace("\u00a0", "")
    if "," in text and text.rfind(",") > text.rfind("."):
        text = text.replace(".", "").replace(",", ".")
    return Decimal(text.replace(",", ""))


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    rules = [(row[0].strip().lower(), row[1].strip()) for row in read(sys.argv[2]) if len(row) > 1]
    totals, unknown, skipped = defaultdict(Decimal), [], 0
    for row in read(sys.argv[1]):
        try:
            value = amount(row[2])
        except (IndexError, InvalidOperation):
            skipped += 1
            continue
        if value >= 0:
            continue
        category = next((c for word, c in rules if word in row[1].lower()), None)
        totals[category or "?"] -= value
        if not category:
            unknown.append(f"{row[0]}\t{-value:.2f}\t{row[1]}")
    for category, total in sorted(totals.items(), key=lambda item: -item[1]):
        print(f"{category}\t{total:.2f}")
    print(f"TOTAL\t{sum(totals.values(), Decimal()):.2f}")
    if unknown:
        print("\nNO CATEGORY (?):", *unknown, sep="\n")
    if skipped:
        print(f"\nSKIPPED LINES: {skipped}")


if __name__ == "__main__":
    main()

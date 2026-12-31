#!/usr/bin/env python3
"""Lists what is due soon. Usage: due.py dates.csv [days]

CSV with a header and three columns: date (YYYY-MM-DD), what, repeat (year, month or empty).
"""
import calendar
import csv
import sys
from datetime import date, timedelta


def day_in(year, month, day):
    """Same day of that month, or its last day (31 -> 30, 29 Feb -> 28)."""
    return date(year, month, min(day, calendar.monthrange(year, month)[1]))


def next_time(first, repeat, today):
    if first >= today or not repeat:
        return first
    if repeat == "year":
        this_year = day_in(today.year, first.month, first.day)
        return this_year if this_year >= today else day_in(today.year + 1, first.month, first.day)
    if repeat == "month":
        this_month = day_in(today.year, today.month, first.day)
        if this_month >= today:
            return this_month
        year, month = (today.year + 1, 1) if today.month == 12 else (today.year, today.month + 1)
        return day_in(year, month, first.day)
    raise ValueError(f"unknown repeat: {repeat}")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    today = date.today()
    limit = today + timedelta(days=int(sys.argv[2]) if len(sys.argv) > 2 else 30)
    found = []
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
        rows = csv.reader(f)
        next(rows, None)
        for row in rows:
            if not row:
                continue
            try:
                when = next_time(date.fromisoformat(row[0].strip()), row[2].strip() if len(row) > 2 else "", today)
            except ValueError as error:
                print(f"SKIPPED line {rows.line_num}: {error}")
                continue
            if when <= limit:
                found.append((when, row[1].strip()))
    for when, what in sorted(found):
        print(f"{when}\t{(when - today).days} days\t{what}")
    if not found:
        print("NOTHING DUE")


if __name__ == "__main__":
    main()

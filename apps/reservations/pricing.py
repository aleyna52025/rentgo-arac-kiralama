from decimal import ROUND_HALF_UP, Decimal

CENT = Decimal("0.01")
WEEK_DAYS = 7
MONTH_DAYS = 30


def money(value) -> Decimal:
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


def cheapest_base_price(days: int, daily: Decimal, weekly: Decimal, monthly: Decimal):
    cost = [Decimal(0)] * (days + 1)
    choice = [None] * (days + 1)
    for n in range(1, days + 1):
        options = [
            (cost[n - 1] + daily, "daily", 1),
            (cost[max(0, n - WEEK_DAYS)] + weekly, "weekly", WEEK_DAYS),
            (cost[max(0, n - MONTH_DAYS)] + monthly, "monthly", MONTH_DAYS),
        ]
        best = min(options, key=lambda o: o[0])
        cost[n], choice[n] = best[0], (best[1], best[2])

    counts = {"monthly": 0, "weekly": 0, "daily": 0}
    n = days
    while n > 0:
        unit, span = choice[n]
        counts[unit] += 1
        n = max(0, n - span)

    prices = {"monthly": monthly, "weekly": weekly, "daily": daily}
    breakdown = [
        {"unit": u, "count": counts[u], "unit_price": money(prices[u]), "subtotal": money(prices[u] * counts[u])}
        for u in ("monthly", "weekly", "daily") if counts[u]
    ]
    return money(cost[days]), breakdown


def discount_for(coupon, subtotal: Decimal) -> Decimal:
    if coupon is None:
        return Decimal("0.00")
    if coupon.discount_type == "percent":
        amount = subtotal * coupon.value / Decimal(100)
    else:
        amount = coupon.value
    return money(min(amount, subtotal))

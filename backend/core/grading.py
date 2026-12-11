from decimal import Decimal
from django.conf import settings


def calculate_grade(marks_obtained, total_marks):
    """Calculate letter grade from explicit GRADING_SCALE configuration."""
    if total_marks is None or Decimal(total_marks) <= 0:
        return "F"
    pct = (Decimal(marks_obtained) / Decimal(total_marks)) * Decimal("100")
    for tier in settings.GRADING_SCALE:
        if float(pct) >= float(tier["min_percentage"]):
            return tier["grade"]
    return "F"

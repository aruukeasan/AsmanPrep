"""Phone numbers are the login for students and parents.

People type them in many ways: "0700 123 456", "+996 (700) 12-34-56", "700123456".
We turn every Kyrgyz number into one form, "+996700123456", so the same phone is always
the same account. Numbers from other countries are accepted if they start with "+".
"""

import re


def normalize_phone(raw: str) -> str | None:
    """Return the phone in "+996XXXXXXXXX" form, or None if it doesn't look like a phone."""
    raw = (raw or "").strip()
    digits = re.sub(r"\D", "", raw)
    if len(digits) == 9 and not raw.startswith("+"):  # 700123456
        digits = "996" + digits
    elif len(digits) == 10 and digits.startswith("0"):  # 0700123456
        digits = "996" + digits[1:]
    if digits.startswith("996"):
        return f"+{digits}" if len(digits) == 12 else None
    if raw.startswith("+") and 8 <= len(digits) <= 15:  # another country
        return f"+{digits}"
    return None

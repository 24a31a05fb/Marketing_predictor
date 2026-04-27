from __future__ import annotations

import math
import re
from typing import Iterable

CTA_WORDS = [
    "buy", "shop", "get", "try", "discover", "learn", "order", "click",
    "visit", "grab", "limited", "exclusive", "free", "save", "offer",
]

EMOJI_PATTERN = re.compile(
    "["
    "\U0001F300-\U0001F5FF"
    "\U0001F600-\U0001F64F"
    "\U0001F680-\U0001F6FF"
    "\U0001F700-\U0001F77F"
    "\U0001F780-\U0001F7FF"
    "\U0001F800-\U0001F8FF"
    "\U0001F900-\U0001F9FF"
    "\U0001FA00-\U0001FA6F"
    "\U0001FA70-\U0001FAFF"
    "]+",
    flags=re.UNICODE,
)


def _safe_split_words(text: str) -> list[str]:
    return [word for word in re.split(r"\s+", (text or "").strip()) if word]


def compute_text_features(ad_text: str, hashtags: str = "") -> dict[str, float]:
    text = (ad_text or "").strip()
    words = _safe_split_words(text)
    letters = [ch for ch in text if ch.isalpha()]
    uppercase_letters = [ch for ch in text if ch.isupper()]
    sentence_parts = [part for part in re.split(r"[.!?]+", text) if part.strip()]
    cta_count = sum(1 for word in CTA_WORDS if word in text.lower())

    return {
        "text_length": len(text),
        "word_count": len(words),
        "has_question": int("?" in text),
        "has_exclamation": int("!" in text),
        "cta_count": cta_count,
        "hashtag_count": len(re.findall(r"#", hashtags or "")),
        "avg_word_length": (sum(len(word) for word in words) / len(words)) if words else 0.0,
        "sentence_count": max(1, len(sentence_parts)) if text else 0,
        "uppercase_ratio": (len(uppercase_letters) / len(letters)) if letters else 0.0,
        "digit_count": sum(ch.isdigit() for ch in text),
        "emoji_count": len(EMOJI_PATTERN.findall(text)),
        "text_length_squared": len(text) ** 2,
    }


def clip_rate(value: float, lower: float = 0.0, upper: float = 0.5) -> float:
    if math.isnan(value):
        return lower
    return max(lower, min(upper, value))

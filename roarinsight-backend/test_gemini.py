
import os
import json
import time
from pathlib import Path
from datetime import datetime, timezone

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

# ---------------------------------------
# CONFIGURATION
# ---------------------------------------

API_KEY = os.getenv("GEMINI_API_KEY")
MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

BUDGET_USD = float(os.getenv("GEMINI_BUDGET_USD", "2.00"))
MAX_OUTPUT_TOKENS = int(
    os.getenv("GEMINI_MAX_OUTPUT_TOKENS", "512")
)

MAX_REQUESTS_PER_MINUTE = int(
    os.getenv("GEMINI_MAX_REQUESTS_PER_MINUTE", "5")
)

MAX_REQUESTS_PER_DAY = int(
    os.getenv("GEMINI_MAX_REQUESTS_PER_DAY", "1000")
)

# Conservative standard paid-tier prices.
INPUT_PRICE = 0.30 / 1_000_000
OUTPUT_PRICE = 2.50 / 1_000_000

# Persistent local usage record.
USAGE_FILE = Path(__file__).with_name("gemini_usage.json")

if not API_KEY:
    raise RuntimeError("GEMINI_API_KEY is missing from .env")

client = genai.Client(api_key=API_KEY)


# ---------------------------------------
# USAGE STORAGE
# ---------------------------------------

def load_usage():
    if not USAGE_FILE.exists():
        return {
            "estimated_cost_usd": 0.0,
            "requests": 0,
            "request_timestamps": [],
            "input_tokens": 0,
            "output_tokens": 0,
        }

    with open(USAGE_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


def save_usage(data):
    with open(USAGE_FILE, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=4)


# ---------------------------------------
# RATE LIMITING
# ---------------------------------------

def check_rate_limits(usage):
    now = time.time()

    # Retain timestamps from the last 24 hours.
    timestamps = [
        timestamp
        for timestamp in usage["request_timestamps"]
        if now - timestamp < 86400
    ]

    usage["request_timestamps"] = timestamps

    requests_last_minute = sum(
        now - timestamp < 60
        for timestamp in timestamps
    )

    if requests_last_minute >= MAX_REQUESTS_PER_MINUTE:
        raise RuntimeError(
            "Rate limit reached: maximum 5 requests per minute."
        )

    if len(timestamps) >= MAX_REQUESTS_PER_DAY:
        raise RuntimeError(
            "Daily request limit reached."
        )

    save_usage(usage)


# ---------------------------------------
# TOKEN COST ESTIMATION
# ---------------------------------------

def calculate_cost(input_tokens, output_tokens):
    return (
        input_tokens * INPUT_PRICE
        + output_tokens * OUTPUT_PRICE
    )


# ---------------------------------------
# GEMINI REQUEST
# ---------------------------------------

def ask_gemini(prompt):
    usage = load_usage()

    # Check request limits.
    check_rate_limits(usage)

    # Check input token count before generating.
    token_result = client.models.count_tokens(
        model=MODEL,
        contents=prompt,
    )

    input_tokens = token_result.total_tokens or 0

    # Reserve the maximum possible output cost.
    estimated_max_cost = calculate_cost(
        input_tokens,
        MAX_OUTPUT_TOKENS,
    )

    current_cost = usage["estimated_cost_usd"]

    if current_cost + estimated_max_cost > BUDGET_USD:
        raise RuntimeError(
            f"Budget protection triggered. "
            f"Current estimated usage: ${current_cost:.6f}. "
            f"Maximum next request estimate: "
            f"${estimated_max_cost:.6f}. "
            f"Budget: ${BUDGET_USD:.2f}."
        )

    print(f"Model: {MODEL}")
    print(f"Input tokens: {input_tokens}")
    print(f"Maximum request estimate: ${estimated_max_cost:.8f}")
    print(f"Current estimated usage: ${current_cost:.8f}")

    # Make the actual API request.
    response = client.models.generate_content(
        model=MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(
            max_output_tokens=MAX_OUTPUT_TOKENS,
        ),
    )

    # Read actual usage returned by Gemini.
    metadata = response.usage_metadata

    actual_input = (
        metadata.prompt_token_count
        if metadata else input_tokens
    ) or input_tokens

    actual_output = (
        metadata.candidates_token_count
        if metadata else 0
    ) or 0

    actual_cost = calculate_cost(
        actual_input,
        actual_output,
    )

    # Record successful request.
    usage["estimated_cost_usd"] += actual_cost
    usage["requests"] += 1
    usage["input_tokens"] += actual_input
    usage["output_tokens"] += actual_output
    usage["request_timestamps"].append(time.time())

    save_usage(usage)

    print("\n========== GEMINI RESPONSE ==========")
    print(response.text)

    print("\n========== USAGE REPORT ==========")
    print(f"Input tokens: {actual_input}")
    print(f"Output tokens: {actual_output}")
    print(f"Estimated paid-tier cost: ${actual_cost:.8f}")
    print(
        f"Total estimated usage: "
        f"${usage['estimated_cost_usd']:.8f}"
    )
    print(
        f"Remaining budget equivalent: "
        f"${max(0, BUDGET_USD - usage['estimated_cost_usd']):.8f}"
    )
    print(f"Successful requests: {usage['requests']}")
    print("=====================================")

    return response.text


# ---------------------------------------
# TEST
# ---------------------------------------

if __name__ == "__main__":
    try:
        prompt = input("\nEnter your Gemini prompt: ").strip()

        if not prompt:
            raise ValueError("Prompt cannot be empty.")

        ask_gemini(prompt)

    except Exception as error:
        print(f"\nGemini test failed: {error}")

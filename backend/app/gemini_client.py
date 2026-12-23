
import os
from dotenv import load_dotenv
from google import genai
from google.genai import types, errors

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY not found in .env file")

MODEL_NAME = "gemini-2.5-flash"

retry_options = types.HttpRetryOptions(
    attempts=4,
    initial_delay=2.0,
    max_delay=16.0,
    exp_base=2,
    jitter=1,
    http_status_codes=[408, 429, 500, 502, 503, 504]
)

client = genai.Client(
    api_key=api_key,
    http_options=types.HttpOptions(
        retry_options=retry_options,
        timeout=60000
    )
)


def generate_response(prompt: str):

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt
        )

        if not response.text:
            raise RuntimeError("Gemini returned an empty response.")

        return response.text

    except errors.APIError as error:
        raise RuntimeError(
            f"Gemini API error ({error.code}): {error.message}"
        ) from error


def evaluate_response(
    domain: str,
    model_name: str,
    question: str,
    response: str
):

    prompt = f"""
You are an expert AI response evaluator.

Evaluate the following response.

Domain: {domain}
Model: {model_name}

Question:
{question}

Response:
{response}

Evaluate:
1. Accuracy (0-100)
2. Relevance (0-100)
3. Completeness (0-100)
4. Clarity (0-100)

Provide detailed feedback.

Return JSON with these exact fields:
accuracy, relevance, completeness, clarity,
overall_score, feedback.

All scores must be numerical values between 0 and 100.
"""

    try:
        result = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.2
            )
        )

        if not result.text:
            raise RuntimeError("Gemini returned an empty evaluation.")

        return result.text

    except errors.APIError as error:
        raise RuntimeError(
            f"Gemini evaluation API error ({error.code}): "
            f"{error.message}"
        ) from error

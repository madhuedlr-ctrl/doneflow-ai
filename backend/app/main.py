import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
from sarvamai import SarvamAI

load_dotenv()

logger = logging.getLogger("doneflow")

app = FastAPI(
    title="DONEFLOW AI",
    description="AI-powered task execution agent",
    version="1.0.0",
)


def _cors_origins() -> list[str]:
    raw = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    if any(origin == "*" for origin in origins):
        logger.warning("Wildcard CORS origin is ignored")
        return ["http://localhost:5173", "http://127.0.0.1:5173"]
    return origins


app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


class TaskRequest(BaseModel):
    task: str

    @field_validator("task")
    @classmethod
    def task_must_be_present(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Task cannot be empty")
        if len(cleaned) > 2000:
            raise ValueError("Task must be 2000 characters or fewer")
        return cleaned


@app.get("/")
def home():
    return {
        "message": "Welcome to DONEFLOW AI!",
        "status": "Backend is running",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/api/breakdown")
def breakdown_task(request: TaskRequest):
    api_key = os.getenv("SARVAM_API_KEY")

    if not api_key:
        raise HTTPException(status_code=500, detail="Sarvam API key is missing")

    try:
        client = SarvamAI(api_subscription_key=api_key)

        response = client.chat.completions_v2(
            model="sarvam-105b",
            messages=[
                {
                    "role": "system",
                    "content": "You are DONEFLOW AI, an execution assistant. Break the user's task into 4 to 7 clear, practical, ordered action steps. Include a short estimated duration for each step. Return only the steps in a readable numbered list.",
                },
                {
                    "role": "user",
                    "content": request.task,
                },
            ],
        )

        breakdown = response.choices[0].message.content
        if not breakdown or not str(breakdown).strip():
            raise HTTPException(
                status_code=502,
                detail="The model returned an empty breakdown. Try again.",
            )

        return {
            "task": request.task,
            "breakdown": breakdown,
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Sarvam breakdown failed")
        raise HTTPException(
            status_code=502,
            detail="The model could not generate a breakdown. Try again.",
        )

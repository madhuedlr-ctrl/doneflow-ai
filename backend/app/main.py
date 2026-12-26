import logging
import os
from fastapi.responses import Response
from fastapi import File, UploadFile, Form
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
@app.post("/api/transcribe")
async def transcribe_audio(
    file: UploadFile = File(...),
    language_code: str = Form("unknown"),
):
    api_key = os.getenv("SARVAM_API_KEY")

    if not api_key:
        raise HTTPException(status_code=500, detail="Sarvam API key is missing")

    allowed_types = {
    "audio/wav", "audio/x-wav", "audio/mpeg",
    "audio/mp3", "audio/mp4", "audio/x-m4a",
    "audio/aac", "audio/ogg", "audio/webm", "audio/flac",
}

    content_type = (file.content_type or "").split(";")[0].lower()

    if content_type not in allowed_types:
        raise HTTPException(status_code=415, detail="Unsupported audio format")

    audio = await file.read()

    if not audio:
        raise HTTPException(status_code=400, detail="Audio file is empty")

    if len(audio) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio must be 10 MB or smaller")

    try:
        client = SarvamAI(api_subscription_key=api_key)

        response = client.speech_to_text.transcribe(
            file=(file.filename or "recording.m4a", audio, content_type),
            model="saaras:v3",
            mode="transcribe",
            language_code=language_code,
        )

        transcript = response.transcript.strip()

        if not transcript:
            raise HTTPException(status_code=502, detail="No speech detected")

        return {
            "transcript": transcript,
            "language_code": response.language_code,
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Saaras transcription failed")
        raise HTTPException(
            status_code=502,
            detail="Audio transcription failed. Please try again.",
        )
    finally:
        await file.close()
    
from fastapi.responses import Response


class SpeechRequest(BaseModel):
    text: str
    language_code: str = "en-IN"
    speaker: str = "ritu"


@app.post("/api/speak")
def speak_text(request: SpeechRequest):
    api_key = os.getenv("SARVAM_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="Sarvam API key is missing",
        )

    text = request.text.strip()

    if not text:
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    if len(text) > 2500:
        raise HTTPException(
            status_code=400,
            detail="Text must be 2500 characters or fewer",
        )

    allowed_languages = {"en-IN", "te-IN"}

    if request.language_code not in allowed_languages:
        raise HTTPException(
            status_code=400,
            detail="Unsupported language",
        )

    try:
        client = SarvamAI(api_subscription_key=api_key)

        result = client.text_to_speech.convert(
            text=text,
            language_code=request.language_code,
            speaker=request.speaker,
            model="bulbul:v3",
            output_audio_codec="mp3",
        )

        audio_data = result.audios[0]

        import base64
        audio_bytes = base64.b64decode(audio_data)

        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={"Cache-Control": "no-store"},
        )

    except HTTPException:
        raise
    except Exception:
        logger.exception("Bulbul text-to-speech failed")
        raise HTTPException(
            status_code=502,
            detail="Speech generation failed. Please try again.",
        )

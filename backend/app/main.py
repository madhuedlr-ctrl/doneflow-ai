import logging
import os
from pathlib import Path
from fastapi.responses import Response
from fastapi import File, UploadFile, Form
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
from sarvamai import SarvamAI

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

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


class PrismTask(BaseModel):
    id: str
    title: str
    priority: str = "medium"
    deadline: str | None = None
    remaining_steps: int = 0


class PrismRequest(BaseModel):
    tasks: list[PrismTask]

    @field_validator("tasks")
    @classmethod
    def validate_tasks(cls, value):
        if not 2 <= len(value) <= 20:
            raise ValueError("Provide between 2 and 20 tasks")
        if len({task.id for task in value}) != len(value):
            raise ValueError("Task IDs must be unique")
        return value


@app.post("/api/prism/prioritize")
def prioritize_tasks(request: PrismRequest):
    api_key = os.getenv("SARVAM_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="Sarvam API key is missing",
        )

    options = {
        task.id: (
            f"Task: {task.title}; Priority: {task.priority}; "
            f"Deadline: {task.deadline or 'Not specified'}; "
            f"Remaining steps: {task.remaining_steps}"
        )
        for task in request.tasks
    }

    try:
        client = SarvamAI(api_subscription_key=api_key)

        result = client.decisions.create(
            model="sarvam-prism",
            state={
                "objective": "Choose the single most important task to work on next.",
                "tasks": options,
            },
            questions={
                "first_task": {
                    "type": "choice",
                    "instructions": (
                        "Evaluate deadlines, urgency, task priority and remaining "
                        "work. Select the one task that should be started first. "
                        "Do not simply select the task with the highest stated "
                        "priority. Consider the full context."
                    ),
                    "criteria": options,
                }
            },
        )

        answer = result.answers["first_task"]

        return {
            "recommended_task_id": answer.choice,
            "confidence": answer.confidence,
            "probabilities": answer.probabilities,
            "model": result.model,
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Sarvam Prism prioritization failed")
        raise HTTPException(
            status_code=502,
            detail="AI task prioritization failed. Please try again.",
        )


class TranslationRequest(BaseModel):
    text: str
    source_language_code: str = "auto"
    target_language_code: str = "te-IN"
    mode: str = "modern-colloquial"


@app.post("/api/translate")
def translate_text(request: TranslationRequest):
    api_key = os.getenv("SARVAM_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="Sarvam API key is missing",
        )

    text = request.text.strip()

    if not text:
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    if len(text) > 1000:
        raise HTTPException(
            status_code=400,
            detail="Mayura supports a maximum of 1000 characters",
        )

    if request.source_language_code not in {"auto", "en-IN", "te-IN"}:
        raise HTTPException(status_code=400, detail="Unsupported source language")

    if request.target_language_code not in {"en-IN", "te-IN"}:
        raise HTTPException(status_code=400, detail="Unsupported target language")

    if request.source_language_code == request.target_language_code:
        raise HTTPException(
            status_code=400,
            detail="Source and target languages must be different",
        )

    if request.mode not in {
        "formal",
        "modern-colloquial",
        "classic-colloquial",
        "code-mixed",
    }:
        raise HTTPException(status_code=400, detail="Unsupported translation mode")

    try:
        client = SarvamAI(api_subscription_key=api_key)

        result = client.text.translate(
            input=text,
            source_language_code=request.source_language_code,
            target_language_code=request.target_language_code,
            model="mayura:v1",
            mode=request.mode,
            output_script="fully-native",
            numerals_format="international",
        )

        return {
            "translated_text": result.translated_text,
            "source_language_code": result.source_language_code,
            "request_id": result.request_id,
            "model": "mayura:v1",
        }

    except Exception:
        logger.exception("Mayura translation failed")
        raise HTTPException(
            status_code=502,
            detail="Translation failed. Please try again.",
        )


# ---------------- DOCUMENT AI: DOCUMENT TO ACTION ----------------

document_jobs: dict[str, str | None] = {}

DOCUMENT_TASK_SCHEMA = """
{
  "type": "object",
  "properties": {
    "document_title": {
      "type": "string",
      "description": "The title or subject of the uploaded document."
    },
    "tasks": {
      "type": "array",
      "description": "Actionable tasks explicitly mentioned in the document.",
      "items": {
        "type": "object",
        "properties": {
          "title": {
            "type": "string",
            "description": "A clear, actionable task."
          },
          "deadline": {
            "type": "string",
            "description": "Explicit deadline in YYYY-MM-DD format, or empty string if absent."
          },
          "priority": {
            "type": "string",
            "enum": ["low", "medium", "high"],
            "description": "Priority based on explicit urgency in the document."
          },
          "details": {
            "type": "string",
            "description": "Relevant instructions or requirements for the task."
          }
        }
      }
    }
  }
}
"""


@app.post("/api/documents/extract")
async def extract_document(file: UploadFile = File(...)):
    api_key = os.getenv("SARVAM_API_KEY")

    if not api_key:
        raise HTTPException(status_code=500, detail="Sarvam API key is missing")

    filename = (file.filename or "").strip()

    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a PDF file")

    content_type = (file.content_type or "").lower()
    if content_type not in {"application/pdf", "application/octet-stream"}:
        raise HTTPException(status_code=400, detail="Only PDF documents are supported")

    content = await file.read()

    if not content:
        raise HTTPException(status_code=400, detail="The uploaded PDF is empty")

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF must be 10 MB or smaller")

    if not content.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="The uploaded file is not a valid PDF")

    try:
        client = SarvamAI(api_subscription_key=api_key)

        job = client.doc_ai.extract(
            file=[(filename, content, "application/pdf")],
            schema=DOCUMENT_TASK_SCHEMA,
            language="en-IN",
            output_format="json",
            mode="basic",
            auto_orient=True,
            instructions=(
                "Extract only tasks and action items explicitly present in the document. "
                "Do not invent tasks, deadlines, or details. Use an empty string when "
                "a deadline is not explicitly stated. Assign priority based on explicit "
                "urgency; otherwise use medium. Preserve the meaning of the document."
            ),
        )

        document_jobs[job.job_id] = job.run_id

        return {
            "job_id": job.job_id,
            "run_id": job.run_id,
            "status": job.status,
            "model": "Sarvam Document AI",
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Document AI extraction could not be started")
        raise HTTPException(
            status_code=502,
            detail="Could not process this document. Please try again.",
        )


@app.get("/api/documents/{job_id}")
def get_document_result(job_id: str):
    if job_id not in document_jobs:
        raise HTTPException(status_code=404, detail="Document job not found")

    api_key = os.getenv("SARVAM_API_KEY")

    if not api_key:
        raise HTTPException(status_code=500, detail="Sarvam API key is missing")

    try:
        client = SarvamAI(api_subscription_key=api_key)
        run_id = document_jobs[job_id]

        status = client.doc_ai.get_status(job_id, run_id=run_id)

        response = {
            "job_id": job_id,
            "status": status.status,
            "progress": status.progress,
        }

        if status.status in {"completed", "partially_completed"}:
            result = client.doc_ai.get_results(
                job_id,
                format="json",
                run_id=run_id,
            )
            response["result"] = result.model_dump(mode="json")

        elif status.status in {"failed", "rejected"}:
            response["error"] = str(status.error or "Document extraction failed")

        return response

    except HTTPException:
        raise
    except Exception:
        logger.exception("Document AI status retrieval failed")
        raise HTTPException(
            status_code=502,
            detail="Could not retrieve document results. Please try again.",
        )


@app.post("/api/dictate")
async def dictate_audio(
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

        response = client.dictate.transcribe(
            file=(file.filename or "mission.webm", audio, content_type),
            style={
                "preset": "clean",
                "rules": "Format spoken productivity goals as clear, concise task descriptions. Preserve names, technical terms, deadlines and important details.",
            },
        )

        cleaned_text = getattr(response, "text", "") or ""
        transcript = getattr(response, "transcript", "") or ""

        if not cleaned_text.strip():
            raise HTTPException(status_code=502, detail="No usable speech detected")

        return {
            "text": cleaned_text,
            "transcript": transcript,
            "degraded": getattr(response, "degraded", None),
            "model": getattr(response, "model", None),
        }

    except HTTPException:
        raise
    except Exception:
        logger.exception("Sarvam Dictate failed")
        raise HTTPException(
            status_code=502,
            detail="Dictate processing failed. Please try again.",
        )
    finally:
        await file.close()

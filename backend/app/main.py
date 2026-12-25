
import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sarvamai import SarvamAI

load_dotenv()

app = FastAPI(
    title="DONEFLOW AI",
    description="AI-powered task execution agent",
    version="1.0.0"
)

class TaskRequest(BaseModel):
    task: str

@app.get("/")
def home():
    return {
        "message": "Welcome to DONEFLOW AI!",
        "status": "Backend is running"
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
                    "content": "You are DONEFLOW AI, an execution assistant. Break the user's task into 4 to 7 clear, practical, ordered action steps. Include a short estimated duration for each step. Return only the steps in a readable numbered list."
                },
                {
                    "role": "user",
                    "content": request.task
                }
            ]
        )

        return {
            "task": request.task,
            "breakdown": response.choices[0].message.content
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from fastapi import FastAPI, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
import json
import os
import shutil
from dotenv import load_dotenv
from groq import Groq

# Import the new pipeline script
from citybrain.scripts.pipeline import process_video_pipeline

load_dotenv()
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY", ""))

app = FastAPI()

# Allow frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load events
events_path = os.path.join(os.path.dirname(__file__), "citybrain", "data", "events.json")
locations_path = os.path.join(os.path.dirname(__file__), "citybrain", "data", "locations.json")

def load_events():
    events = []
    if os.path.exists(events_path):
        with open(events_path, "r") as f:
            events = json.load(f)
    return events

# Basic endpoints
@app.get("/events")
def get_all_events():
    return load_events()

@app.get("/locations")
def get_locations():
    locations = {}
    if os.path.exists(locations_path):
        with open(locations_path, "r") as f:
            locations = json.load(f)
    return locations

@app.get("/events/{location}")
def get_events_by_location(location: str):
    events = load_events()
    filtered = [e for e in events if e.get("location","").lower() == location.lower()]
    return filtered

location_aliases = {
    "blue area": "blue_area",
    "f7": "f7",
    "f-7": "f7",
    "faizabad": "faizabad"
}

@app.get("/search/")
def search(q: str):
    events = load_events()
    
    if not groq_client.api_key:
        print("Warning: GROQ_API_KEY is not set. Falling back to simple search.")
        q_lower = q.lower()
        for alias in location_aliases:
            if alias in q_lower:
                loc = location_aliases[alias]
                return [e for e in events if e.get("location") == loc]
        return []

    sys_prompt = f"""
    You are a smart city JSON filtering assistant. 
    The user will ask a query in natural language. 
    Here is the array of all current traffic events: {json.dumps(events)}
    
    Filter this array precisely according to the user's intent. 
    Reply ONLY with the filtered JSON array. Do not add markdown backticks. If no events match, return [].
    """
    
    try:
        completion = groq_client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": sys_prompt
                },
                {
                    "role": "user",
                    "content": q
                }
            ],
            model="llama-3.3-70b-versatile",
            temperature=0.1,
        )
        
        response_content = completion.choices[0].message.content.strip()
        
        # In case the model still outputs markdown backticks, strip them:
        if response_content.startswith("```json"):
            response_content = response_content[7:]
        elif response_content.startswith("```"):
            response_content = response_content[3:]
            
        if response_content.endswith("```"):
            response_content = response_content[:-3]
            
        return json.loads(response_content.strip())
        
        return []

# File Upload / Pipeline Endpoint
@app.post("/api/process_video/")
async def upload_and_process_video(
    background_tasks: BackgroundTasks,
    location: str = Form(...),
    file: UploadFile = File(...)
):
    try:
        # Save uploaded file temporarily
        base_dir = os.path.dirname(__file__)
        videos_dir = os.path.join(base_dir, "citybrain", "data", "videos")
        os.makedirs(videos_dir, exist_ok=True)
        
        file_path = os.path.join(videos_dir, file.filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Spawn the ML processing task into the background so we don't block the request
        data_dir = os.path.join(base_dir, "citybrain", "data")
        background_tasks.add_task(process_video_pipeline, file_path, location, data_dir)
        
        return {
            "message": f"Successfully uploaded {file.filename}. ML Pipeline is now processing in the background.",
            "location": location,
            "status": "processing"
        }
    except Exception as e:
        return {"error": str(e)}

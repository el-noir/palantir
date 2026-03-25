import os
import cv2
import json
from ultralytics import YOLO
from collections import Counter
from datetime import timedelta

def extract_frames_from_video(video_path, output_folder, fps=1):
    """Extracts frames from a video specific to a location."""
    os.makedirs(output_folder, exist_ok=True)
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"Error: Could not open video {video_path}")
        return []
        
    original_fps = cap.get(cv2.CAP_PROP_FPS)
    if original_fps == 0:
        original_fps = 30
        
    frame_interval = int(round(original_fps / fps))
    frame_count = 0
    extracted_files = []
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
            
        if frame_count % frame_interval == 0:
            # We use a timestamp-like naming or just sequential
            # To avoid overwriting old frames if we process multiple videos for same location,
            # we can append a random hash or the current timestamp, but for hackathon simplicity
            # we will just use a large number based on existing frame count.
            existing_frames = len(os.listdir(output_folder)) if os.path.exists(output_folder) else 0
            filename = os.path.join(output_folder, f"frame_{existing_frames + len(extracted_files)}.jpg")
            
            # Resize image to save YOLO inference time for a hackathon demo
            frame_resized = cv2.resize(frame, (640, 480))
            cv2.imwrite(filename, frame_resized)
            extracted_files.append(filename)
            
        frame_count += 1
        
    cap.release()
    print(f"Extracted {len(extracted_files)} frames to {output_folder}")
    return extracted_files

def process_video_pipeline(video_path, location_id, data_dir):
    """
    1. Extracts frames
    2. Runs YOLO on them
    3. Appends to detections.json
    4. Regenerates events.json
    """
    frames_dir = os.path.join(data_dir, "frames", location_id)
    detections_file = os.path.join(data_dir, "detections.json")
    locations_file = os.path.join(data_dir, "locations.json")
    events_file = os.path.join(data_dir, "events.json")
    
    # 1. Extract
    print(f"Starting extraction for {video_path}...")
    new_frame_paths = extract_frames_from_video(video_path, frames_dir)
    
    if not new_frame_paths:
        print("No frames extracted. Aborting pipeline.")
        return False
        
    # 2. Detect
    print("Loading YOLO model...")
    model = YOLO("yolov8n.pt")
    
    new_detections = []
    for path in new_frame_paths:
        results = model(path, verbose=False)
        objects = []
        for box in results[0].boxes:
            class_id = int(box.cls)
            label = model.names[class_id]
            objects.append(label)
            
        # Extract relative frame name for JSON
        frame_filename = os.path.basename(path)
        new_detections.append({
            "frame": f"data/frames/{location_id}/{frame_filename}",
            "location": location_id,
            "objects": objects
        })
        
    # 3. Append to existing detections
    all_detections = []
    if os.path.exists(detections_file):
        with open(detections_file, "r") as f:
            try:
                all_detections = json.load(f)
            except:
                all_detections = []
                
    all_detections.extend(new_detections)
    
    with open(detections_file, "w") as f:
        json.dump(all_detections, f, indent=2)
        
    # 4. Regenerate Events
    # In a real app we'd only generate events for the new detections, but the current generate script 
    # rebuilds everything from the detections file.
    
    locations_data = {}
    if os.path.exists(locations_file):
        with open(locations_file, "r") as f:
            locations_data = json.load(f)
            
    events = []
    for d in all_detections:
        counts = Counter(d["objects"])

        # Determine events based on thresholds
        event_type = None
        if counts["car"] > 25:
            event_type = "heavy_traffic"
        elif counts["car"] > 15:
            event_type = "traffic_congestion"
        elif counts["person"] > 10:
            event_type = "crowd_detected"

        if event_type:
            loc_id = d["location"]
            coords = locations_data.get(loc_id, {})
            
            # Simple timestamp reconstruction based on filename frame index
            frame_filename = os.path.basename(d["frame"])
            try:
                # "frame_123.jpg" -> 123
                frame_idx = int(frame_filename.split('_')[1].split('.')[0])
                timestamp_sec = frame_idx // 30
                td = str(timedelta(seconds=timestamp_sec))
                if len(td.split(':')) == 3:
                    parts = td.split(':')
                    td = f"{int(parts[0]):02d}:{int(parts[1]):02d}:{int(parts[2]):02d}"
            except:
                td = "00:00:00"

            record = {
                "event": event_type,
                "location": loc_id,
                "lat": coords.get("lat"),
                "lng": coords.get("lng"),
                "frame": frame_filename,
                "timestamp": td,
                "cars": counts.get("car", 0),
                "trucks": counts.get("truck", 0),
                "buses": counts.get("bus", 0),
                "motorcycles": counts.get("motorcycle", 0),
                "people": counts.get("person", 0)
            }
            events.append(record)

    with open(events_file, "w") as f:
        json.dump(events, f, indent=2)
        
    print(f"Pipeline complete! Generated {len(events)} total events.")
    return True

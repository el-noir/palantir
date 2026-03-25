from ultralytics import YOLO
import os
import json

def detect_objects_in_frames(frames_base_dir, output_file):
    print("Loading YOLO model...")
    model = YOLO("yolov8n.pt")
    
    detections = []
    
    for location in os.listdir(frames_base_dir):
        loc_dir = os.path.join(frames_base_dir, location)
        
        if not os.path.isdir(loc_dir):
            continue
            
        print(f"Detecting objects for location: {location}")
        
        # Process frames for this location
        frame_files = [f for f in os.listdir(loc_dir) if f.startswith('frame_') and f.endswith('.jpg')]
        # Sort sequentially
        frame_files.sort(key=lambda x: int(x.split('_')[1].split('.')[0]))
        
        for frame in frame_files:
            path = os.path.join(loc_dir, frame)
            
            # Predict
            results = model(path, verbose=False)
            
            objects = []
            for box in results[0].boxes:
                class_id = int(box.cls)
                label = model.names[class_id]
                objects.append(label)
                
            detections.append({
                "frame": f"data/frames/{location}/{frame}",
                "location": location,
                "objects": objects
            })

    with open(output_file, 'w') as f:
        json.dump(detections, f, indent=2)
        
    print(f"Saved detections to {output_file}")


if __name__ == "__main__":
    frames_dir = "d:/Hackaton/palantir/backend/citybrain/data/frames"
    output_path = "d:/Hackaton/palantir/backend/citybrain/data/detections.json"
    
    detect_objects_in_frames(frames_dir, output_path)

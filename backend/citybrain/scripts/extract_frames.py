import cv2
import os

def extract_frames(video_path, output_folder, fps=1):
    os.makedirs(output_folder, exist_ok=True)
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"Error: Could not open video {video_path}")
        return
        
    # Get original fps
    original_fps = cap.get(cv2.CAP_PROP_FPS)
    if original_fps == 0:
        original_fps = 30 # Default if can't read
        print("Warning: Could not get original FPS, assuming 30.")
        
    frame_interval = int(round(original_fps / fps))
    frame_count = 0
    extracted_count = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
            
        if frame_count % frame_interval == 0:
            filename = os.path.join(output_folder, f"frame_{frame_count}.jpg")
            cv2.imwrite(filename, frame)
            extracted_count += 1
            
        frame_count += 1
        
    cap.release()
    print(f"Extracted {extracted_count} frames from {video_path} to {output_folder}")

if __name__ == "__main__":
    base_dir = "d:/Hackaton/palantir/backend/citybrain"
    video_base = os.path.join(base_dir, "data/videos")
    frame_base = os.path.join(base_dir, "data/frames")
    
    videos = [
        {"file": "blue_area.mp4", "location": "blue_area"},
        {"file": "faizabad.mp4", "location": "faizabad"}
    ]
    
    print(f"Checking for videos in {video_base}...")
    
    for v in videos:
        v_path = os.path.join(video_base, v["file"])
        f_dir = os.path.join(frame_base, v["location"])
        
        if os.path.exists(v_path):
            print(f"Extracting frames for {v['location']}...")
            extract_frames(v_path, f_dir)
        else:
            print(f"Could not find video: {v_path}")

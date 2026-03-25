import os
import json
from datetime import timedelta

def generate_metadata(frames_base_dir, output_file):
    metadata = []
    
    # Iterate over locations
    if not os.path.exists(frames_base_dir):
        print(f"Directory {frames_base_dir} does not exist.")
        return
        
    for location in os.listdir(frames_base_dir):
        loc_dir = os.path.join(frames_base_dir, location)
        if not os.path.isdir(loc_dir):
            continue
            
        frame_files = [f for f in os.listdir(loc_dir) if f.startswith('frame_') and f.endswith('.jpg')]
        # Sort by frame index
        frame_files.sort(key=lambda x: int(x.split('_')[1].split('.')[0]))
        
        for f in frame_files:
            frame_idx = int(f.split('_')[1].split('.')[0])
            # frame_idx is in terms of original framerate or extracted?
            # actually our script extracts 1 per second, so the frame_idx from script is sequential by original fps, e.g. 0, 30, 60...
            # so timestamp in seconds is frame_idx / 30 roughly. Let's just use frame_idx / 30 for timestamp
            # wait, my extract_script did frame_count % frame_interval == 0
            # so frame_count is original frames. If original fps was 30, frame_count is 0, 30, 60...
            # timestamp in seconds = frame_count / 30
            timestamp_sec = frame_idx // 30 
            td = timedelta(seconds=timestamp_sec)
            time_str = str(td)
            # pad to HH:MM:SS
            if len(time_str.split(':')) == 3:
                # 0:01:00 -> 00:01:00
                parts = time_str.split(':')
                time_str = f"{int(parts[0]):02d}:{int(parts[1]):02d}:{int(parts[2]):02d}"
            
            record = {
                "frame": f"data/frames/{location}/{f}",
                "location": location,
                "timestamp": time_str
            }
            metadata.append(record)
            
    with open(output_file, 'w') as f:
        json.dump(metadata, f, indent=4)
        
    print(f"Generated metadata for {len(metadata)} frames at {output_file}")

if __name__ == "__main__":
    generate_metadata("d:/Hackaton/palantir/backend/citybrain/data/frames", "d:/Hackaton/palantir/citybrain/data/frames_metadata.json")

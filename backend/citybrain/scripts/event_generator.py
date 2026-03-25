import json
from collections import Counter
import os

def generate_events(detections_file, locations_file, output_file):
    print("Loading detections and locations...")
    
    with open(detections_file, "r") as f:
        detections = json.load(f)
        
    with open(locations_file, "r") as f:
        locations_data = json.load(f)

    events = []

    for d in detections:
        counts = Counter(d["objects"])

        # Determine events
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
            
            # Simple timestamp reconstruction if we don't have it yet:
            # But wait, looking back we didn't save timestamp to detections, 
            # let's just make it up using the frame number index, similar to what we did in generate_metadata.py
            frame_filename = os.path.basename(d["frame"])
            frame_idx = int(frame_filename.split('_')[1].split('.')[0])
            timestamp_sec = frame_idx // 30
            from datetime import timedelta
            td = str(timedelta(seconds=timestamp_sec))
            if len(td.split(':')) == 3:
                parts = td.split(':')
                td = f"{int(parts[0]):02d}:{int(parts[1]):02d}:{int(parts[2]):02d}"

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

    with open(output_file, "w") as f:
        json.dump(events, f, indent=2)
        
    print(f"Generated {len(events)} events saved to {output_file}")

if __name__ == "__main__":
    base_dir = "d:/Hackaton/palantir/backend/citybrain/data"
    
    det_file = os.path.join(base_dir, "detections.json")
    loc_file = os.path.join(base_dir, "locations.json")
    out_file = os.path.join(base_dir, "events.json")
    
    generate_events(det_file, loc_file, out_file)

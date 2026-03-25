import os
import shutil

# Create directories
dirs = [
    'citybrain/data/videos',
    'citybrain/data/frames/blue_area',
    'citybrain/data/frames/faizabad',
    'citybrain/scripts'
]

for d in dirs:
    os.makedirs(d, exist_ok=True)

# Move and rename videos if they exist in standard path
if os.path.exists('videos/bluearea.mp4') and not os.path.exists('citybrain/data/videos/blue_area.mp4'):
    shutil.move('videos/bluearea.mp4', 'citybrain/data/videos/blue_area.mp4')

if os.path.exists('videos/faizabad.mp4') and not os.path.exists('citybrain/data/videos/faizabad.mp4'):
    shutil.move('videos/faizabad.mp4', 'citybrain/data/videos/faizabad.mp4')

"use client";

import { useEffect, useState, useRef } from 'react';
import MapboxGl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

// React Three Fiber
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Html } from '@react-three/drei';

import { EventRecord } from '../types/event';
import { getEventsUrl, getSearchUrl, getLocationsUrl } from '../lib/api';
import { EventSearch } from './ui/EventSearch';
import { EventList } from './ui/EventList';

// Helper: Convert Lat/Lng to Mapbox Mercator Coordinates
// Note: Mapbox internally uses Mercator coordinates between 0 and 1.
// To perfectly sync Three.js with Mapbox, we use the custom layer interface.
// However, the easiest way to overlay R3F on Mapbox without complex custom layer boilerplate
// is to use Mapbox's `MercatorCoordinate.fromLngLat` and pass the transform matrix to the camera.

export default function City3D() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map>(null);
  const [events, setEvents] = useState<EventRecord[]>([]);

  useEffect(() => {
    // 1. Initial Data Fetch
    fetch(getEventsUrl())
      .then(res => res.json())
      .then(data => setEvents(Array.isArray(data) ? data : []))
      .catch(err => console.error("Error fetching map events:", err));

    // 2. Real-time polling
    const interval = setInterval(() => {
      fetch(getEventsUrl())
        .then(res => res.json())
        .then(data => setEvents(Array.isArray(data) ? data : []))
        .catch(err => console.error("Error polling map events:", err));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!mapContainer.current) return;

    // Use token from env only to avoid committing secrets.
    MapboxGl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";

    const map = new MapboxGl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [73.0479, 33.6844], // Islamabad center
      zoom: 13,
      pitch: 60,
      bearing: -17.6,
      antialias: true,
    });
    
    mapRef.current = map;

    map.on('style.load', () => {
      // Insert the 3D building layer beneath any symbol layers
      const layers = map.getStyle()?.layers;
      let labelLayerId;
      if (layers) {
        for (let i = 0; i < layers.length; i++) {
          const layer = layers[i] as any;
          if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
            labelLayerId = layer.id;
            break;
          }
        }
      }

      map.addLayer(
        {
          id: 'add-3d-buildings',
          source: 'composite',
          'source-layer': 'building',
          filter: ['==', 'extrude', 'true'],
          type: 'fill-extrusion',
          minzoom: 15,
          paint: {
            'fill-extrusion-color': '#aaa',
            // Use an 'interpolate' expression to add a smooth transition effect to
            // the buildings as the user zooms in.
            'fill-extrusion-height': [
              'interpolate',
              ['linear'],
              ['zoom'],
              15, 0,
              15.05, ['get', 'height']
            ],
            'fill-extrusion-base': [
              'interpolate',
              ['linear'],
              ['zoom'],
              15, 0,
              15.05, ['get', 'min_height']
            ],
            'fill-extrusion-opacity': 0.6
          }
        },
        labelLayerId
      );
    });

    return () => {
      // Clean up map on unmount
      map.remove();
    };
  }, []);

  const [locations, setLocations] = useState<Record<string, { lat: number, lng: number }>>({});

  useEffect(() => {
    fetch(getLocationsUrl())
      .then(res => res.json())
      .then(data => setLocations(data))
      .catch(err => console.error("Error fetching locations:", err));
  }, []);

  // Update Mapbox standard HTML DOM markers when events change
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    
    // Clear old markers (hacky way for hackathon to avoid complex React ref tracking)
    // We attach a specific class to our markers so we can wipe them easily
    document.querySelectorAll('.traffic-event-marker').forEach(marker => marker.remove());

    events.forEach((e, idx) => {
      // Determine coordinates exactly as instructed
      let lng = 73.0479;
      let lat = 33.6844;
      
      // We no longer strictly hardcode based on just object map, we trust e.lat/lng or fallbacks
      if (e.lat && e.lng) {
        lat = e.lat;
        lng = e.lng;
      } else if (locations[e.location.toLowerCase()]) {
        lat = locations[e.location.toLowerCase()].lat;
        lng = locations[e.location.toLowerCase()].lng;
      }
      
      // Add slight jitter so events at the exact same location don't perfectly overlap
      const jitterLat = Math.sin(idx * 43.2) * 0.001;
      const jitterLng = Math.cos(idx * 71.5) * 0.001;

      // Create DOM element for the marker to style like our 3D block
      const el = document.createElement('div');
      el.className = 'traffic-event-marker';
      
      const isHeavy = e.cars > 20;
      const height = e.cars ? (e.cars / 5) * 10 + 20 : 20; // scale up height
      
      el.style.width = '15px';
      el.style.height = `${height}px`;
      el.style.backgroundColor = isHeavy ? 'rgba(255, 0, 0, 0.8)' : 'rgba(255, 165, 0, 0.8)';
      // Add a 3D isometric trick using box-shadow
      el.style.boxShadow = `3px 3px 5px rgba(0,0,0,0.3), inset 2px 2px 0px rgba(255,255,255,0.3)`;
      el.style.border = '1px solid ' + (isHeavy ? '#8b0000' : '#ff8c00');
      el.style.borderRadius = '2px';
      el.style.cursor = 'pointer';
      // Animate pulsing via css
      el.style.animation = 'pulse 2s infinite';

      const popupHtml = `
        <div style="background:white; padding:5px; border-radius:5px; min-width: 200px">
          <b style="color: ${isHeavy ? 'red' : 'darkorange'}; text-transform: capitalize;">${e.event.replace('_', ' ')}</b><br/>
          <small>Time: ${e.timestamp}</small><br/>
          <small>Cars: ${e.cars || 0}</small><br/>
          <img src="/frames/${e.location}/${e.frame}" width="100%" style="margin-top: 5px; border-radius: 4px; border: 1px solid #ccc;" />
        </div>
      `;

      new MapboxGl.Marker({ element: el })
        .setLngLat([lng + jitterLng, lat + jitterLat])
        .setPopup(new MapboxGl.Popup({ offset: 25 }).setHTML(popupHtml))
        .addTo(map);
    });

  }, [events, locations]);

  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (query: string) => {
    try {
      setIsSearching(true);
      const res = await fetch(getSearchUrl(query));
      const data = await res.json();
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Search error:", err);
    } finally {
      setIsSearching(false);
    }
  };

  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Use a hardcoded location for demo simplicity or prompt user
    const locationStr = prompt("Enter location for this video (e.g. blue_area, f7, faizabad):", "blue_area");
    if (!locationStr) return;

    setUploading(true);
    setUploadMessage("Uploading to ML pipeline...");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("location", locationStr.toLowerCase());

    const uploadUrl = process.env.NEXT_PUBLIC_API_URL 
      ? `${process.env.NEXT_PUBLIC_API_URL}/api/process_video/`
      : 'http://127.0.0.1:8000/api/process_video/';

    try {
      const res = await fetch(uploadUrl, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setUploadMessage("ML pipeline processing in background!");
        setTimeout(() => setUploadMessage(""), 5000);
      } else {
        setUploadMessage("Error: " + (data.error || "Upload failed"));
      }
    } catch (err) {
      console.error(err);
      setUploadMessage("Failed to upload video.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="w-full flex gap-6 mt-4">
      {/* Left panel: Search & List */}
      <div className="w-1/3 flex flex-col gap-4">
        <EventSearch onSearch={handleSearch} isLoading={isSearching} />
        
        {/* ML Upload Area */}
        <div className="bg-neutral-800 border border-neutral-700 p-4 rounded-xl shadow-md">
          <h3 className="text-white font-medium mb-3 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-purple-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
            </svg>
            Automated ML Ingestion
          </h3>
          <input 
            type="file" 
            accept="video/mp4" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleUpload} 
          />
          <button 
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg transition-colors font-medium text-sm flex items-center justify-center disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Upload Local Video"}
          </button>
          {uploadMessage && <p className="text-xs text-purple-300 mt-2">{uploadMessage}</p>}
        </div>

        <EventList events={events} />
      </div>

      {/* Right panel: 3D Visualization Mapbox */}
      <div className="w-2/3 bg-neutral-900 rounded-xl shadow-2xl overflow-hidden border border-neutral-800 relative" style={{ height: "600px" }}>
        
        <div className="absolute top-4 left-4 z-10 bg-black/50 text-white px-3 py-1 rounded backdrop-blur-sm pointer-events-none border border-white/10 text-sm font-medium">
          CityBrain 3D Intelligence View
        </div>
        
        {/* Mapbox Container */}
        <div ref={mapContainer} style={{ width: '100%', height: '100%' }} />

        {/* Global Styles for the Marker animation */}
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes pulse {
            0% { transform: scale(1); opacity: 0.9; }
            50% { transform: scale(1.1); opacity: 1; }
            100% { transform: scale(1); opacity: 0.9; }
          }
          .mapboxgl-popup-content {
            color: #333;
            padding: 10px;
            border-radius: 8px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
          }
          .mapboxgl-popup-close-button {
            font-size: 16px;
            color: #666;
            right: 5px;
            top: 5px;
          }
        `}} />
      </div>
    </div>
  );
}

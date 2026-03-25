"use client";

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useState } from 'react';
import L from 'leaflet';

// Fix missing marker icons in leaflet
const customIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface EventRecord {
  event: string;
  location: string;
  lat: number;
  lng: number;
  frame: string;
  timestamp: string;
  cars: number;
  trucks: number;
  buses: number;
  motorcycles: number;
  people: number;
}

export default function CityMap() {
  const [events, setEvents] = useState<EventRecord[]>([]);

  useEffect(() => {
    fetch("http://127.0.0.1:8000/events")
      .then(res => res.json())
      .then(data => setEvents(data))
      .catch(err => console.error("Error fetching defaults:", err));
  }, []);

  return (
    <div className="w-full flex flex-col gap-4">
      <div className="w-full max-w-2xl mx-auto">
        <input
          className="w-full px-4 py-3 rounded-lg border border-neutral-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow bg-white text-black"
          type="text"
          placeholder="What happened in Blue Area?"
          onKeyDown={async (e) => {
            if (e.key === "Enter") {
              const query = (e.target as HTMLInputElement).value;
              try {
                const res = await fetch(`http://127.0.0.1:8000/search/?q=${encodeURIComponent(query)}`);
                const data = await res.json();
                setEvents(data);
              } catch (err) {
                console.error("Search error:", err);
              }
            }
          }}
        />
      </div>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-neutral-200">
        <MapContainer center={[33.6844, 73.0479]} zoom={12} style={{ height: "600px", width: "100%", zIndex: 0 }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {events.map((e, idx) => (
            <Marker key={idx} position={[e.lat, e.lng]} icon={customIcon}>
              <Popup>
                <div className="flex flex-col gap-2">
                  <h3 className="font-bold text-lg text-blue-600 capitalize">{e.event.replace('_', ' ')}</h3>
                  <div className="text-sm">
                    <b>Time:</b> {e.timestamp}<br/>
                    <b>Location:</b> <span className="capitalize">{e.location.replace('_', ' ')}</span><br/>
                    <b>Vehicles:</b> {e.cars} Cars, {e.buses} Buses, {e.motorcycles} Bikes<br/>
                    <b>People:</b> {e.people}
                  </div>
                  <img src={`/frames/${e.location}/${e.frame}`} width="200" className="rounded-md border border-neutral-300 mt-2" alt={e.event} />
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

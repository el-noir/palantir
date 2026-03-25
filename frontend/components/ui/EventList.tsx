import React from 'react';
import { EventRecord } from '../../types/event';

interface EventListProps {
  events: EventRecord[];
}

export function EventList({ events }: EventListProps) {
  return (
    <div className="bg-white rounded-xl shadow-md border border-neutral-200 p-4 flex-1 max-h-[500px] overflow-y-auto">
      <h2 className="font-bold text-lg text-neutral-800 mb-3 border-b pb-2">Traffic Events ({events.length})</h2>
      <div className="flex flex-col gap-3">
        {events.length === 0 ? (
          <p className="text-neutral-500 italic">No events found.</p>
        ) : (events.slice(0, 50).map((e, idx) => (
          <div key={idx} className="p-3 bg-red-50 border border-red-100 rounded-lg hover:shadow transition-shadow">
            <div className="font-bold text-red-700 capitalize">{e.event.replace('_', ' ')}</div>
            <div className="text-sm text-neutral-600 flex justify-between mt-1">
              <span className="capitalize">{e.location.replace('_', ' ')}</span>
              <span>{e.timestamp}</span>
            </div>
          </div>
        )))}
        {events.length > 50 && <p className="text-neutral-400 text-sm text-center italic mt-2">... and {events.length - 50} more</p>}
      </div>
    </div>
  );
}

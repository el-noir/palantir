export interface EventRecord {
  event: string;
  location: string;
  lat?: number;
  lng?: number;
  frame: string;
  timestamp: string;
  cars: number;
  trucks: number;
  buses: number;
  motorcycles: number;
  people: number;
}

export type LocationRecord = Record<string, { lat: number; lng: number }>;

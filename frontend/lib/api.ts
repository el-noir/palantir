const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export const getEventsUrl = () => `${BASE_URL}/events`;
export const getLocationsUrl = () => `${BASE_URL}/locations`;
export const getSearchUrl = (query: string) => `${BASE_URL}/search/?q=${encodeURIComponent(query)}`;

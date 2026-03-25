import React from 'react';

interface EventSearchProps {
  onSearch: (query: string) => void;
  isLoading?: boolean;
}

export function EventSearch({ onSearch, isLoading = false }: EventSearchProps) {
  return (
    <div className="bg-white p-4 rounded-xl shadow-md border border-neutral-200">
      <div className="relative">
        <input
          className={`w-full px-4 py-3 rounded-lg border border-neutral-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow bg-neutral-50 text-black placeholder-neutral-400 ${isLoading ? 'opacity-70' : ''}`}
          type="text"
          placeholder="e.g., 'Find heavy traffic near F7 yesterday' ✨"
          disabled={isLoading}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !isLoading) {
              const query = (e.target as HTMLInputElement).value;
              if (query.trim()) {
                onSearch(query.trim());
              }
            }
          }}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </div>
      <p className="text-xs text-neutral-400 mt-2 px-1 flex flex-row items-center gap-1">
        Powered by Groq x LLaMA 3.3
      </p>
    </div>
  );
}

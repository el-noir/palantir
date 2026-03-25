"use client";

import Image from "next/image";

import dynamic from "next/dynamic";

const City3D = dynamic(() => import("../components/City3D"), {
  ssr: false,
  loading: () => <p className="text-center p-12 text-gray-500">Loading 3D Intelligence Map...</p>
});

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center p-8 bg-zinc-50 font-sans text-neutral-900">
      <main className="w-full max-w-6xl flex flex-col items-center gap-8">
        <header className="flex flex-col items-center gap-2 text-center w-full">
          <h1 className="text-4xl font-extrabold tracking-tight text-blue-900">
            CityBrain Intelligence Map
          </h1>
          <p className="text-lg text-neutral-600">
            Hackathon Demo: AI Object Detection & Traffic Events
          </p>
        </header>

        <div className="w-full">
          <City3D />
        </div>
      </main>
    </div>
  );
}


"use client";

import MilkTracker from '@/components/milk-tracker';
import { DataProvider } from '@/hooks/use-data';

export default function Home() {
  return (
    <DataProvider>
      <main className="min-h-screen bg-background text-foreground">
        <MilkTracker />
      </main>
    </DataProvider>
  );
}

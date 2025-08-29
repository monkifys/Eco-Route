'use client';

import { useState } from 'react';
import { findGreenerRoutes, type RouteResult } from '@/app/actions';
import { RouteFinderForm } from '@/components/route-finder-form';
import { RouteResultsDisplay } from '@/components/route-results-display';
import { Leaf, LoaderCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RouteResult | null>(null);
  const { toast } = useToast();

  const handleSearch = async (values: { start: string; end: string }) => {
    setLoading(true);
    setResults(null);
    try {
      const resultData = await findGreenerRoutes(values);
      setResults(resultData);
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "An error occurred",
        description: error instanceof Error ? error.message : "Please try again later.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container mx-auto px-4 py-8 md:py-16">
      <div className="mx-auto max-w-3xl text-center">
        <div className="mb-8 flex items-center justify-center gap-3">
          <Leaf className="h-10 w-10 text-primary" />
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl font-headline">
            EcoRoute Navigator
          </h1>
        </div>
        <p className="mb-10 text-lg text-muted-foreground">
          Find the most eco-friendly route for your journey. Enter your start and end locations to see estimated CO₂ emissions and get a greener route recommendation from our AI.
        </p>
      </div>
      
      <div className="mx-auto max-w-2xl">
        <RouteFinderForm onSubmit={handleSearch} loading={loading} />
      </div>

      {loading && (
        <div className="mt-16 flex flex-col items-center justify-center gap-4 text-center">
          <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
          <p className="text-lg font-medium text-muted-foreground">
            Analyzing routes and calculating emissions...
          </p>
        </div>
      )}

      {results && (
        <div className="mt-12">
          <RouteResultsDisplay results={results} />
        </div>
      )}
    </main>
  );
}


'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { findGreenerRoutes, type RouteResult } from '@/app/actions';
import { RouteFinderForm } from '@/components/route-finder-form';
import { RouteResultsDisplay } from '@/components/route-results-display';
import { LoaderCircle, Moon, Sun, User, LogOut, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Sidebar, SidebarContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider } from '@/components/ui/sidebar';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function ThemeToggle() {
  const { setTheme, theme } = useTheme()

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(theme === "light" ? "dark" : "light")}
    >
      <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RouteResult | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { toast } = useToast();
  const [showApiKeyWarning, setShowApiKeyWarning] = useState(false);
  const [showGeminiKeyWarning, setShowGeminiKeyWarning] = useState(false);


  useEffect(() => {
    // This is a simple mock auth check. In a real app, you'd verify a token.
    const loggedIn = localStorage.getItem('isLoggedIn') === 'true';
    if (!loggedIn) {
      router.push('/');
    } else {
      setIsAuthenticated(true);
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('isLoggedIn');
    router.push('/');
  };

  const handleSearch = async (values: { start: string; end: string }) => {
    setLoading(true);
    setResults(null);
    setShowApiKeyWarning(false);
    setShowGeminiKeyWarning(false);
    try {
      const resultData = await findGreenerRoutes(values);
      if (resultData.usingMockData) {
        setShowApiKeyWarning(true);
      }
      if (resultData.usingMockSuggestion) {
        setShowGeminiKeyWarning(true);
      }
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
  
  // Render nothing or a loading spinner until authentication check is complete
  if (!isAuthenticated) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background">
            <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
        </div>
    );
  }

  return (
    <SidebarProvider>
    <Sidebar>
      <SidebarHeader>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground font-headline">
          EcoRoute
        </h1>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild>
                <Link href="/profile">
                  <User />
                  <span>Profile</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
      </SidebarContent>
       <div className="p-2 mt-auto flex flex-col gap-2">
            <div className="flex items-center justify-between">
                <ThemeToggle />
                 <Button variant="ghost" onClick={handleLogout} className="w-full justify-start gap-2">
                    <LogOut className="h-5 w-5" />
                    <span>Logout</span>
                 </Button>
            </div>
      </div>
    </Sidebar>
    <SidebarInset>
        <main className="container mx-auto px-4 py-8 md:py-16 flex-1">
            <div className="mx-auto max-w-3xl text-center mb-12">
              <h1 className="text-4xl font-bold tracking-tight text-primary sm:text-5xl lg:text-6xl font-headline">
                Find Your Greenest Path
              </h1>
              <p className="mt-6 text-lg text-muted-foreground">
                Enter your journey details to get AI-powered recommendations for the most eco-friendly route, minimizing your carbon footprint.
              </p>
            </div>
            
            <div className="mx-auto max-w-2xl">
              {showApiKeyWarning && (
                  <Alert variant="destructive" className="mb-4 bg-yellow-50 border-yellow-300 text-yellow-800 [&>svg]:text-yellow-600">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>Missing Google Maps API Key</AlertTitle>
                      <AlertDescription>
                          The Google Maps API key is not configured. The app is currently using mock route data. For real routes, please add your key to the GOOGLE_MAPS_API_KEY environment variable.
                      </AlertDescription>
                  </Alert>
              )}
               {showGeminiKeyWarning && (
                  <Alert variant="destructive" className="mb-4 bg-yellow-50 border-yellow-300 text-yellow-800 [&>svg]:text-yellow-600">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>Missing Gemini API Key</AlertTitle>
                      <AlertDescription>
                         The Gemini API key is not configured, so route recommendations are based on simple logic (lowest CO₂). For AI-powered recommendations, please add your key to the GEMINI_API_KEY environment variable.
                      </AlertDescription>
                  </Alert>
              )}
              <RouteFinderForm onSubmit={handleSearch} loading={loading} />
            </div>

            {loading && (
              <div className="mt-16 flex flex-col items-center justify-center gap-4 text-center">
                <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
                <p className="text-lg font-medium text-muted-foreground">
                  Analyzing routes and calculating emissions...
                </p>
                <p className="text-sm text-muted-foreground/80">Our AI is finding the best path for you and the planet.</p>
              </div>
            )}

            {results && (
              <div className="mt-12">
                <RouteResultsDisplay results={results} />
              </div>
            )}
      </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

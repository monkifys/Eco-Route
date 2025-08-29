import type { Route, RouteResult } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Leaf, Bike, Car, Bus, Truck, WandSparkles, Route as RouteIcon, Cloud, Map } from 'lucide-react';
import type { Icon as LucideIcon } from 'lucide-react';
import { EmissionChart } from './emission-chart';
import { Button } from './ui/button';

interface RouteResultsDisplayProps {
  results: RouteResult;
}

const vehicleInfo: { [key: string]: { icon: LucideIcon, label: string } } = {
  twoWheelers: { icon: Bike, label: '2-Wheelers' },
  fourWheelers: { icon: Car, label: 'Cars' },
  buses: { icon: Bus, label: 'Buses' },
  trucks: { icon: Truck, label: 'Trucks' },
};

function VehicleInfoDisplay({ type, count, emissionKg }: { type: keyof typeof vehicleInfo; count: number, emissionKg: number }) {
  const { icon: Icon, label } = vehicleInfo[type];
  return (
    <div className="flex flex-col items-center text-center gap-1 p-2 rounded-md bg-muted/50 flex-1 min-w-[100px]">
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-muted-foreground" />
        <span className="font-bold text-lg text-foreground">{count.toLocaleString()}</span>
      </div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium text-primary">{(emissionKg).toFixed(2)} kg CO₂</p>
    </div>
  );
}


export function RouteResultsDisplay({ results }: RouteResultsDisplayProps) {
  const { routes, suggestion } = results;
  const recommendedRoute = routes.find(r => r.routeId === suggestion.recommendedRouteId);

  return (
    <div className="space-y-8">
      <Alert className="border-primary/50 bg-primary/10 shadow-md">
        <WandSparkles className="h-4 w-4 !text-primary" />
        <AlertTitle className="text-primary font-headline">AI Recommendation</AlertTitle>
        <AlertDescription className="text-primary/90">
          {suggestion.reasoning}
        </AlertDescription>
      </Alert>

      {recommendedRoute && (
        <Card className="shadow-lg border-primary/20">
          <CardHeader>
            <CardTitle>Emission Breakdown for Recommended Route</CardTitle>
            <CardDescription>This chart shows the CO₂ contribution of each vehicle type for the suggested greenest route.</CardDescription>
          </CardHeader>
          <CardContent>
            <EmissionChart breakdown={recommendedRoute.emissionBreakdown} />
          </CardContent>
        </Card>
      )}

      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-center font-headline">All Route Options</h2>
        {routes.map((route) => {
          const isRecommended = route.routeId === suggestion.recommendedRouteId;
          return (
            <Card key={route.routeId} className={`transition-all shadow-lg ${isRecommended ? 'border-primary ring-2 ring-primary' : 'border-border'}`}>
              <CardHeader className="flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-xl font-headline">{route.name}</CardTitle>
                   <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <RouteIcon className="h-4 w-4" />
                      <span>{route.distance} km</span>
                    </div>
                     <div className="flex items-center gap-2">
                      <Cloud className="h-4 w-4" />
                      <span>
                        Total CO₂: <span className="font-bold text-foreground">{(route.co2Emissions / 1000).toFixed(2)} kg</span>
                      </span>
                    </div>
                  </div>
                </div>
                 <div className="flex items-center gap-4">
                  <Button asChild variant="outline" size="sm">
                      <a href={route.googleMapsUrl} target="_blank" rel="noopener noreferrer">
                        <Map className="mr-2 h-4 w-4" />
                        View Map
                      </a>
                  </Button>
                  {isRecommended && (
                    <Badge variant="default" className="bg-primary hover:bg-primary/90 whitespace-nowrap">
                      <Leaf className="mr-2 h-4 w-4" />
                      Recommended
                    </Badge>
                  )}
                 </div>
              </CardHeader>
              <CardContent>
                <Separator className="mb-4" />
                 <div className="space-y-3">
                    <p className="text-sm font-medium text-foreground">Estimated Daily Traffic & Emissions</p>
                    <div className="flex flex-wrap items-stretch justify-center gap-2 sm:gap-4">
                      <VehicleInfoDisplay type="twoWheelers" count={route.vehicleCounts.twoWheelers} emissionKg={route.emissionBreakdown.twoWheelers / 1000} />
                      <VehicleInfoDisplay type="fourWheelers" count={route.vehicleCounts.fourWheelers} emissionKg={route.emissionBreakdown.fourWheelers / 1000} />
                      <VehicleInfoDisplay type="buses" count={route.vehicleCounts.buses} emissionKg={route.emissionBreakdown.buses / 1000} />
                      <VehicleInfoDisplay type="trucks" count={route.vehicleCounts.trucks} emissionKg={route.emissionBreakdown.trucks / 1000} />
                    </div>
                  </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

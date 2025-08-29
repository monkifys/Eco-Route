import type { Route, RouteResult } from '@/app/actions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Leaf, Bike, Car, Bus, Truck, WandSparkles, Route as RouteIcon, Cloud } from 'lucide-react';
import type { Icon as LucideIcon } from 'lucide-react';
import { EmissionChart } from './emission-chart';

interface RouteResultsDisplayProps {
  results: RouteResult;
}

const vehicleInfo: { [key: string]: { icon: LucideIcon, label: string } } = {
  twoWheelers: { icon: Bike, label: '2-Wheelers' },
  fourWheelers: { icon: Car, label: 'Cars' },
  buses: { icon: Bus, label: 'Buses' },
  trucks: { icon: Truck, label: 'Trucks' },
};

function VehicleCount({ type, count }: { type: keyof typeof vehicleInfo; count: number }) {
  const { icon: Icon, label } = vehicleInfo[type];
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Icon className="h-5 w-5" />
      <span className="font-medium text-foreground">{count.toLocaleString()}</span>
      <span className="hidden sm:inline">{label}</span>
    </div>
  );
}

export function RouteResultsDisplay({ results }: RouteResultsDisplayProps) {
  const { routes, suggestion } = results;
  const recommendedRoute = routes.find(r => r.routeId === suggestion.recommendedRouteId);

  return (
    <div className="space-y-8">
      <Alert className="border-accent bg-accent/10 shadow-md">
        <WandSparkles className="h-4 w-4 !text-accent" />
        <AlertTitle className="text-accent font-headline">AI Recommendation</AlertTitle>
        <AlertDescription className="text-accent-foreground/80">
          {suggestion.reasoning}
        </AlertDescription>
      </Alert>

      {recommendedRoute && (
        <Card>
          <CardHeader>
            <CardTitle>Emission Breakdown for Recommended Route</CardTitle>
          </CardHeader>
          <CardContent>
            <EmissionChart breakdown={recommendedRoute.emissionBreakdown} />
          </CardContent>
        </Card>
      )}

      <div className="space-y-6">
        {routes.map((route) => {
          const isRecommended = route.routeId === suggestion.recommendedRouteId;
          return (
            <Card key={route.routeId} className={`transition-all shadow-lg ${isRecommended ? 'border-primary ring-2 ring-primary ring-offset-2 ring-offset-background' : ''}`}>
              <CardHeader className="flex-row items-start justify-between space-y-0 pb-4">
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
                        CO₂: <span className="font-bold text-foreground">{(route.co2Emissions / 1000).toFixed(2)} kg</span>
                      </span>
                    </div>
                  </div>
                </div>
                {isRecommended && (
                  <Badge variant="default" className="bg-primary hover:bg-primary/90 whitespace-nowrap">
                    <Leaf className="mr-2 h-4 w-4" />
                    Greener Route
                  </Badge>
                )}
              </CardHeader>
              <CardContent>
                <Separator className="mb-4" />
                <div className="space-y-3">
                  <p className="text-sm font-medium text-foreground">Estimated Vehicle Traffic</p>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <VehicleCount type="twoWheelers" count={route.vehicleCounts.twoWheelers} />
                    <VehicleCount type="fourWheelers" count={route.vehicleCounts.fourWheelers} />
                    <VehicleCount type="buses" count={route.vehicleCounts.buses} />
                    <VehicleCount type="trucks" count={route.vehicleCounts.trucks} />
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

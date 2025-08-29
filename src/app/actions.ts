'use server';

import { suggestGreenerRoute, type SuggestGreenerRouteInput, type SuggestGreenerRouteOutput } from '@/ai/flows/suggest-greener-route';
import { z } from 'zod';

const formSchema = z.object({
  start: z.string().min(3, 'Start location must be at least 3 characters'),
  end: z.string().min(3, 'End location must be at least 3 characters'),
});

export interface VehicleCounts {
  twoWheelers: number;
  fourWheelers: number;
  buses: number;
  trucks: number;
}

export interface Route {
  routeId: string;
  name: string;
  distance: number;
  vehicleCounts: VehicleCounts;
  co2Emissions: number;
}

export interface RouteResult {
  routes: Route[];
  suggestion: SuggestGreenerRouteOutput;
}

const EMISSION_FACTORS = {
  twoWheelers: 50, // g CO2/km
  fourWheelers: 120, // g CO2/km
  buses: 820, // g CO2/km
  trucks: 1000, // g CO2/km
};

function calculateEmissions(distance: number, vehicles: VehicleCounts): number {
  const twoWheelerEmissions = vehicles.twoWheelers * distance * EMISSION_FACTORS.twoWheelers;
  const fourWheelerEmissions = vehicles.fourWheelers * distance * EMISSION_FACTORS.fourWheelers;
  const busEmissions = vehicles.buses * distance * EMISSION_FACTORS.buses;
  const truckEmissions = vehicles.trucks * distance * EMISSION_FACTORS.trucks;

  return twoWheelerEmissions + fourWheelerEmissions + busEmissions + truckEmissions;
}

const random = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

export async function findGreenerRoutes(
  values: z.infer<typeof formSchema>
): Promise<RouteResult> {
  const validatedFields = formSchema.safeParse(values);

  if (!validatedFields.success) {
    throw new Error('Invalid input');
  }
  
  await new Promise(resolve => setTimeout(resolve, 1500));

  const { start, end } = validatedFields.data;

  const mockRoutesData = [
    { routeId: 'route-1', name: `Expressway Route`, distance: random(15, 25) },
    { routeId: 'route-2', name: `City Center Route`, distance: random(10, 14) },
    { routeId: 'route-3', name: `Scenic Bypass`, distance: random(26, 35) },
  ];

  const routesWithEmissions = mockRoutesData.map(route => {
    const vehicleCounts: VehicleCounts = {
      twoWheelers: random(200, 1500),
      fourWheelers: random(500, 2500),
      buses: random(50, 200),
      trucks: random(30, 150),
    };
    const co2Emissions = calculateEmissions(route.distance, vehicleCounts);

    return {
      ...route,
      vehicleCounts,
      co2Emissions: Math.round(co2Emissions),
    };
  });

  const aiInput: SuggestGreenerRouteInput = {
    routes: routesWithEmissions.map(r => ({
      routeId: r.routeId,
      distance: r.distance,
      vehicleCounts: r.vehicleCounts,
      co2Emissions: r.co2Emissions,
    })),
  };

  const suggestion = await suggestGreenerRoute(aiInput);

  return { routes: routesWithEmissions, suggestion };
}

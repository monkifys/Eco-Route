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

export interface EmissionBreakdown {
  twoWheelers: number;
  fourWheelers: number;
  buses: number;
  trucks: number;
  total: number;
}

export interface Route {
  routeId: string;
  name: string;
  distance: number;
  vehicleCounts: VehicleCounts;
  co2Emissions: number;
  emissionBreakdown: EmissionBreakdown;
  googleMapsUrl: string;
}

export interface RouteResult {
  routes: Route[];
  suggestion: SuggestGreenerRouteOutput;
}

// Based on the Java prototype
const EMISSION_FACTORS = {
  twoWheelers: 40, // g CO2/km
  fourWheelers: 120, // g CO2/km
  buses: 820, // g CO2/km
  trucks: 1000, // g CO2/km
};

const VEHICLE_MIX = {
  twoWheelers: 0.5,
  fourWheelers: 0.35,
  buses: 0.1,
  trucks: 0.05,
};

const BASE_FLOW = 3000; // vehicles per hour for urban arterial

function calculateEmissions(distance: number, vehicles: VehicleCounts): EmissionBreakdown {
  const PEAK_HOURS = 4;
  const OFFPEAK_HOURS = 20;
  const OFFPEAK_MULTIPLIER = 0.5;

  const dailyMultiplier = PEAK_HOURS + OFFPEAK_HOURS * OFFPEAK_MULTIPLIER;

  const twoWheelerEmissions = vehicles.twoWheelers * distance * EMISSION_FACTORS.twoWheelers * dailyMultiplier;
  const fourWheelerEmissions = vehicles.fourWheelers * distance * EMISSION_FACTORS.fourWheelers * dailyMultiplier;
  const busEmissions = vehicles.buses * distance * EMISSION_FACTORS.buses * dailyMultiplier;
  const truckEmissions = vehicles.trucks * distance * EMISSION_FACTORS.trucks * dailyMultiplier;

  const total = twoWheelerEmissions + fourWheelerEmissions + busEmissions + truckEmissions;

  return {
    twoWheelers: Math.round(twoWheelerEmissions),
    fourWheelers: Math.round(fourWheelerEmissions),
    buses: Math.round(busEmissions),
    trucks: Math.round(truckEmissions),
    total: Math.round(total),
  };
}

// Simple hash function to create a pseudo-random number from a string
function simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash |= 0; // Convert to 32bit integer
    }
    return Math.abs(hash);
}

const landmarkTypes = ["Bridge", "Flyover", "Bypass", "Expressway", "Highway", "Main Rd", "Connector"];
const areaSuffixes = ["Nagar", "Pally", "Ganj", "Abad", "Pur"];

function generateRouteName(start: string, end: string, seed: number): string {
    const startWord = start.split(" ")[0];
    const endWord = end.split(" ")[0];
    const type = landmarkTypes[seed % landmarkTypes.length];
    
    const randomChoice = seed % 4;

    switch(randomChoice) {
        case 0: return `via ${startWord} ${areaSuffixes[(seed + 1) % areaSuffixes.length]}`;
        case 1: return `${endWord} ${type}`;
        case 2: return `${startWord}-${endWord} Link Road`;
        default: return `Scenic ${type} to ${endWord}`;
    }
}


export async function findGreenerRoutes(
  values: z.infer<typeof formSchema>
): Promise<RouteResult> {
  const validatedFields = formSchema.safeParse(values);

  if (!validatedFields.success) {
    throw new Error('Invalid input');
  }
  
  await new Promise(resolve => setTimeout(resolve, 1500));

  const { start, end } = validatedFields.data;

  // Generate dynamic but deterministic routes based on start/end locations
  const seed = simpleHash(`${start}-${end}`);
  const baseDistance = 10 + (seed % 15); // Base distance between 10km and 25km

  const mockRoutesData = Array.from({ length: 3 }, (_, i) => {
    const routeSeed = simpleHash(`${start}-${end}-${i}`);
    const distance = baseDistance + (routeSeed % 10) - 5; // Vary distance by +/- 5km
    const durationFree = distance * 2; // ~30km/h free flow
    const trafficMultiplier = 1.2 + ((routeSeed % 10) / 10); // 1.2x to 2.2x traffic duration
    const durationTraffic = durationFree * trafficMultiplier;
    
    return { 
      routeId: `route-${i + 1}`, 
      name: generateRouteName(start, end, routeSeed),
      distance: Math.max(5, Math.round(distance)), // Ensure min distance
      durationFree: Math.round(durationFree), 
      durationTraffic: Math.round(durationTraffic),
      googleMapsUrl: `https://www.google.com/maps/dir/${encodeURIComponent(start)}/${encodeURIComponent(end)}`
    };
  });


  const routesWithEmissions = mockRoutesData.map(route => {
    const congestionRatio = route.durationTraffic / route.durationFree;
    let vehicleFlowHr = BASE_FLOW / congestionRatio;
    vehicleFlowHr = Math.max(200, Math.min(6000, vehicleFlowHr)); // Clamp flow

    const vehicleCounts: VehicleCounts = {
      twoWheelers: Math.round(vehicleFlowHr * VEHICLE_MIX.twoWheelers),
      fourWheelers: Math.round(vehicleFlowHr * VEHICLE_MIX.fourWheelers),
      buses: Math.round(vehicleFlowHr * VEHICLE_MIX.buses),
      trucks: Math.round(vehicleFlowHr * VEHICLE_MIX.trucks),
    };
    
    const emissionBreakdown = calculateEmissions(route.distance, vehicleCounts);

    return {
      ...route,
      vehicleCounts,
      co2Emissions: emissionBreakdown.total,
      emissionBreakdown,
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

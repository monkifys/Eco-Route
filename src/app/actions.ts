'use server';

import { suggestGreenerRoute, type SuggestGreenerRouteInput, type SuggestGreenerRouteOutput } from '@/ai/flows/suggest-greener-route';
import { z } from 'zod';
import { Client, TravelMode } from "@googlemaps/google-maps-services-js";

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


const mapsClient = new Client({});

export async function findGreenerRoutes(
  values: z.infer<typeof formSchema>
): Promise<RouteResult> {
  const validatedFields = formSchema.safeParse(values);

  if (!validatedFields.success) {
    throw new Error('Invalid input');
  }

  const { start, end } = validatedFields.data;
  
  if (!process.env.GOOGLE_MAPS_API_KEY) {
      throw new Error("Google Maps API key is not configured. Please set the GOOGLE_MAPS_API_KEY environment variable.");
  }

  const directionsResponse = await mapsClient.directions({
      params: {
          origin: start,
          destination: end,
          mode: TravelMode.driving,
          alternatives: true,
          key: process.env.GOOGLE_MAPS_API_KEY,
      }
  });

  if (directionsResponse.data.status !== 'OK') {
      throw new Error(`Failed to fetch routes from Google Maps: ${directionsResponse.data.error_message || directionsResponse.data.status}`);
  }

  const routesFromApi = directionsResponse.data.routes;

  const routesWithEmissions = routesFromApi.map((gmapRoute, i) => {
    const distanceKm = gmapRoute.legs[0].distance.value / 1000;
    const durationTrafficSec = gmapRoute.legs[0].duration.value;
    
    // Estimate free-flow duration. A simple heuristic: assume traffic adds 20-100% to travel time.
    // A more complex model could use historical data. Here we assume traffic adds at least 20%.
    const durationFreeFlowSec = durationTrafficSec / 1.2; 
    
    const congestionRatio = durationTrafficSec / durationFreeFlowSec;
    let vehicleFlowHr = BASE_FLOW / congestionRatio;
    vehicleFlowHr = Math.max(200, Math.min(6000, vehicleFlowHr)); // Clamp flow

    const vehicleCounts: VehicleCounts = {
      twoWheelers: Math.round(vehicleFlowHr * VEHICLE_MIX.twoWheelers),
      fourWheelers: Math.round(vehicleFlowHr * VEHICLE_MIX.fourWheelers),
      buses: Math.round(vehicleFlowHr * VEHICLE_MIX.buses),
      trucks: Math.round(vehicleFlowHr * VEHICLE_MIX.trucks),
    };
    
    const emissionBreakdown = calculateEmissions(distanceKm, vehicleCounts);

    return {
      routeId: `route-${i}`,
      name: gmapRoute.summary || `Route ${i + 1}`,
      distance: Math.round(distanceKm),
      vehicleCounts,
      co2Emissions: emissionBreakdown.total,
      emissionBreakdown,
      googleMapsUrl: `https://www.google.com/maps/dir/${encodeURIComponent(start)}/${encodeURIComponent(end)}`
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


'use server';

import {
  suggestGreenerRoute,
  type SuggestGreenerRouteInput,
  type SuggestGreenerRouteOutput,
} from '@/ai/flows/suggest-greener-route';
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
  usingMockData?: boolean;
  usingMockSuggestion?: boolean;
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

function getMockRoutes(start: string, end: string): Route[] {
    const mockRoutesData = [
        { name: `Via Main Street`, distance: 10 + Math.random() * 5, durationTrafficSec: 900 + Math.random() * 600 },
        { name: `Via Highway`, distance: 15 + Math.random() * 5, durationTrafficSec: 700 + Math.random() * 500 },
        { name: `Via City Bypass`, distance: 12 + Math.random() * 5, durationTrafficSec: 800 + Math.random() * 550 },
    ];
    return generateRoutes(mockRoutesData, start, end);
}


function generateRoutes(
    routesFromApi: { summary?: string, name?: string, legs: any[] } | any[],
    start: string,
    end: string
): Route[] {
    return routesFromApi.map((gmapRoute, i) => {
        const distanceKm = gmapRoute.legs ? gmapRoute.legs[0].distance.value / 1000 : gmapRoute.distance;
        const durationTrafficSec = gmapRoute.legs ? gmapRoute.legs[0].duration.value : gmapRoute.durationTrafficSec;
        
        const durationFreeFlowSec = durationTrafficSec / (1.2 + Math.random() * 0.8);
        const congestionRatio = Math.max(1, durationTrafficSec / durationFreeFlowSec);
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
            name: gmapRoute.summary || gmapRoute.name || `Route ${i + 1}`,
            distance: Math.round(distanceKm),
            vehicleCounts,
            co2Emissions: emissionBreakdown.total,
            emissionBreakdown,
            googleMapsUrl: `https://www.google.com/maps/dir/${encodeURIComponent(start)}/${encodeURIComponent(end)}`,
        };
    });
}


export async function findGreenerRoutes(
  values: z.infer<typeof formSchema>
): Promise<RouteResult> {
  const validatedFields = formSchema.safeParse(values);

  if (!validatedFields.success) {
    throw new Error('Invalid input');
  }

  const { start, end } = validatedFields.data;
  
  const mapsClient = new Client({});

  let routesWithEmissions: Route[];
  let usingMockData = false;
  let usingMockSuggestion = false;
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!googleMapsApiKey) {
    console.warn("Google Maps API key is not configured. Falling back to mock data.");
    routesWithEmissions = getMockRoutes(start, end);
    usingMockData = true;
  } else {
    try {
        const directionsResponse = await mapsClient.directions({
            params: {
                origin: start,
                destination: end,
                mode: TravelMode.driving,
                alternatives: true,
                key: googleMapsApiKey,
            },
        });

        if (directionsResponse.data.status !== 'OK') {
            throw new Error(`Failed to fetch routes from Google Maps: ${directionsResponse.data.error_message || directionsResponse.data.status}`);
        }
        routesWithEmissions = generateRoutes(directionsResponse.data.routes, start, end);
    } catch(e) {
        console.error("Failed to fetch from Google Maps, falling back to mock data.", e);
        routesWithEmissions = getMockRoutes(start, end);
        usingMockData = true;
    }
  }


  const aiInput: SuggestGreenerRouteInput = {
    routes: routesWithEmissions.map(r => ({
      routeId: r.routeId,
      distance: r.distance,
      vehicleCounts: r.vehicleCounts,
      co2Emissions: r.co2Emissions,
    })),
  };
  
  let suggestion: SuggestGreenerRouteOutput;

  try {
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
        throw new Error("Gemini API key is not configured.");
    }
    suggestion = await suggestGreenerRoute(aiInput);
  } catch (error) {
      console.warn("Failed to get AI suggestion, falling back to basic logic.", error);
      usingMockSuggestion = true;
      // Fallback logic: find the route with the lowest CO2 emissions.
      const greenestRoute = [...routesWithEmissions].sort((a, b) => a.co2Emissions - b.co2Emissions)[0];
      suggestion = {
          recommendedRouteId: greenestRoute.routeId,
          reasoning: `This route is recommended because it has the lowest estimated CO₂ emissions of ${(greenestRoute.co2Emissions / 1000).toFixed(2)} kg. (This recommendation was generated by fallback logic as the AI service is unavailable).`
      };
  }

  return { routes: routesWithEmissions, suggestion, usingMockData, usingMockSuggestion };
}

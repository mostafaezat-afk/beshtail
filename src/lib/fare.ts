export type Demand = "normal" | "peak" | "high";

export type FareSettings = {
  base: number;
  perKm: number;
  perMinute: number;
  minimum: number;
};

export type FareExtras = {
  waiting: number;
  stops: number;
  passengers: number;
};

export const DEFAULT_FARE_SETTINGS: FareSettings = {
  base: 5,
  perKm: 6,
  perMinute: 0.5,
  minimum: 15,
};

export const DEMAND_MULTIPLIERS: Record<Demand, number> = {
  normal: 1,
  peak: 1.2,
  high: 1.5,
};

export function roundFareToFive(value: number) {
  return Math.round(value / 5) * 5;
}

export function calculateFare(input: {
  distanceKm: number;
  durationMinutes: number;
  settings?: FareSettings;
  demand?: Demand;
  extras?: Partial<FareExtras>;
}) {
  const settings = input.settings ?? DEFAULT_FARE_SETTINGS;
  const demand = input.demand ?? "normal";
  const extras = {
    waiting: Math.max(0, input.extras?.waiting ?? 0),
    stops: Math.max(0, input.extras?.stops ?? 0),
    passengers: Math.max(0, input.extras?.passengers ?? 0),
  };
  const baseCost = settings.base + Math.max(0, input.distanceKm) * settings.perKm + Math.max(0, input.durationMinutes) * settings.perMinute;
  const demandAdjusted = baseCost * DEMAND_MULTIPLIERS[demand];
  const extrasTotal = extras.waiting + extras.stops + extras.passengers;
  const beforeRounding = Math.max(settings.minimum, demandAdjusted + extrasTotal);
  return {
    baseCost,
    demandAdjusted,
    extrasTotal,
    beforeRounding,
    rounded: roundFareToFive(beforeRounding),
    minimumApplied: demandAdjusted + extrasTotal < settings.minimum,
  };
}

export function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const radius = 6371000;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * radius * Math.asin(Math.sqrt(h));
}

export function formatDuration(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}` : `${minutes}:${String(rest).padStart(2, "0")}`;
}

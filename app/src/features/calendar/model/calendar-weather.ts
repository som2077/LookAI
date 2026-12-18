import { request } from "@/shared/api/http";

export type CalendarForecast = {
  dateKey: string;
  highC: number;
  lowC: number;
  rainChance: number;
  condition: string;
};

type ForecastResponse = {
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    weather_code?: number[];
  };
};

function conditionForCode(code: number): string {
  if (code <= 2) return "Clear / partly cloudy";
  if (code === 3) return "Cloudy";
  if (code <= 49) return "Foggy";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Showers";
  if (code <= 86) return "Snow showers";
  return "Thunderstorm";
}

/** Open-Meteo supplies up to 14 days; dates outside that range have no forecast. */
export async function fetchCalendarForecast(
  latitude: number,
  longitude: number,
): Promise<Record<string, CalendarForecast>> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    daily: "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code",
    forecast_days: "14",
    timezone: "auto",
  });
  const response = await request<ForecastResponse>({
    url: `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
    timeoutMs: 8000,
    retries: 0,
  });
  const daily = response.daily;
  const result: Record<string, CalendarForecast> = {};
  for (let index = 0; index < (daily?.time?.length ?? 0); index++) {
    const dateKey = daily?.time?.[index];
    const high = daily?.temperature_2m_max?.[index];
    const low = daily?.temperature_2m_min?.[index];
    if (!dateKey || !Number.isFinite(high) || !Number.isFinite(low)) continue;
    result[dateKey] = {
      dateKey,
      highC: Math.round(high!),
      lowC: Math.round(low!),
      rainChance: Math.round(daily?.precipitation_probability_max?.[index] ?? 0),
      condition: conditionForCode(daily?.weather_code?.[index] ?? 0),
    };
  }
  return result;
}

export const travelRadiusKmOptions = [5, 10, 15, 25, 50] as const;

export type TravelRadiusKm = (typeof travelRadiusKmOptions)[number];

export interface Area {
  id: string;
  label: string;
}

export interface AreaPage {
  items: Area[];
  nextCursor: string | null;
}

export interface AreaSearchInput {
  afterId: string | null;
  limit: number;
  query: string;
}

export interface DeviceCoordinates {
  latitude: number;
  longitude: number;
}

export interface LocationPreferenceInput {
  areaId: string;
  radiusKm: TravelRadiusKm;
}

export interface LocationPreference extends LocationPreferenceInput {
  areaLabel: string;
}

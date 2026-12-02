export type Language = "en" | "bn";

export interface LocalizedText {
  en: string;
  bn: string;
}

export interface Station {
  code: string;
  name: LocalizedText;
  city: LocalizedText;
}

export interface PopularRoute {
  id: string;
  fromCode: string;
  toCode: string;
  from: LocalizedText;
  to: LocalizedText;
  distanceKm: number;
  duration: LocalizedText;
  dailyTrains: number;
  startingFareBdt: number;
  tag?: LocalizedText;
}

export interface FeaturedTrain {
  id: string;
  number: string;
  name: LocalizedText;
  fromCode: string;
  toCode: string;
  route: LocalizedText;
  departureTime: string;
  arrivalTime: string;
  duration: LocalizedText;
  classes: string[];
  offDay: LocalizedText;
}

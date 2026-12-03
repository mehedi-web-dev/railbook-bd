export const COACH_CLASSES = [
  'AC_B',
  'AC_S',
  'Snigdha',
  'F_Berth',
  'F_Seat',
  'F_Chair',
  'S_Chair',
  'Shovon',
  'Shulov',
] as const;

export type CoachClass = (typeof COACH_CLASSES)[number];

export const TRAIN_TYPES = [
  'Intercity',
  'Mail',
  'Express',
  'Commuter',
  'Shuttle',
] as const;

export type TrainType = (typeof TRAIN_TYPES)[number];

export const OPERATING_DAYS = [
  'Saturday',
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
] as const;

export type OperatingDay = (typeof OPERATING_DAYS)[number];

export const DATA_SOURCES = ['official_verified', 'demo'] as const;

export type DataSource = (typeof DATA_SOURCES)[number];

export const SEAT_TYPES = [
  'Standard',
  'Window',
  'Aisle',
  'Berth_Lower',
  'Berth_Upper',
  'Cabin',
] as const;

export type SeatType = (typeof SEAT_TYPES)[number];

export const SEAT_POSITIONS = [
  'Window',
  'Aisle',
  'Middle',
  'Lower',
  'Upper',
] as const;

export type SeatPosition = (typeof SEAT_POSITIONS)[number];

export const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
export const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

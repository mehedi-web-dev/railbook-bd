import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { CoachModel } from '../modules/coaches/coach.model.js';
import { RouteModel } from '../modules/routes/route.model.js';
import { ScheduleModel } from '../modules/schedules/schedule.model.js';
import { SeatModel } from '../modules/seats/seat.model.js';
import { StationModel } from '../modules/stations/station.model.js';
import { TrainModel } from '../modules/trains/train.model.js';

/**
 * Demo / Reference seed dataset derived from Phase 01 frontend reference data.
 * Marked explicitly as `dataSource: 'demo'` with `lastVerifiedAt: null`
 * until verified against authoritative Bangladesh Railway timetables.
 */
const DEMO_STATIONS = [
  {
    name: 'Dhaka (Kamalapur)',
    nameBn: 'ঢাকা (কমলাপুর)',
    code: 'DA',
    division: 'Dhaka',
    district: 'Dhaka',
    address: 'Kamalapur, Motijheel, Dhaka 1000',
  },
  {
    name: 'Chattogram',
    nameBn: 'চট্টগ্রাম',
    code: 'CGP',
    division: 'Chattogram',
    district: 'Chattogram',
    address: 'Station Road, Chattogram 4000',
  },
  {
    name: "Cox's Bazar",
    nameBn: 'কক্সবাজার',
    code: 'CXB',
    division: 'Chattogram',
    district: "Cox's Bazar",
    address: "Jhilongja, Cox's Bazar 4700",
  },
  {
    name: 'Sylhet',
    nameBn: 'সিলেট',
    code: 'SYL',
    division: 'Sylhet',
    district: 'Sylhet',
    address: 'Kadamtali, Sylhet 3100',
  },
  {
    name: 'Rajshahi',
    nameBn: 'রাজশাহী',
    code: 'RAJ',
    division: 'Rajshahi',
    district: 'Rajshahi',
    address: 'Station Road, Rajshahi 6000',
  },
  {
    name: 'Khulna',
    nameBn: 'খুলনা',
    code: 'KHL',
    division: 'Khulna',
    district: 'Khulna',
    address: 'Power House More, Khulna 9100',
  },
  {
    name: 'Cumilla',
    nameBn: 'কুমিল্লা',
    code: 'COM',
    division: 'Chattogram',
    district: 'Cumilla',
    address: 'Shashongacha, Cumilla 3500',
  },
];

const DEMO_TRAINS = [
  {
    name: 'Suborno Express',
    nameBn: 'সুবর্ণ এক্সপ্রেস',
    trainNumber: '701',
    trainType: 'Intercity' as const,
    description: 'Demo reference schedule — Chattogram to Dhaka intercity service',
    coachClasses: ['Snigdha', 'S_Chair'] as const,
    operatingDays: [
      'Saturday',
      'Sunday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
    ] as const,
    fromCode: 'CGP',
    toCode: 'DA',
    intermediateCodes: ['COM'],
    distance: 321,
    estimatedDuration: 295,
    departureTime: '07:30',
    arrivalTime: '12:25',
    routeCode: 'CGP-DA-701',
  },
  {
    name: 'Sonar Bangla Express',
    nameBn: 'সোনার বাংলা এক্সপ্রেস',
    trainNumber: '787',
    trainType: 'Intercity' as const,
    description: 'Demo reference schedule — Dhaka to Chattogram intercity service',
    coachClasses: ['Snigdha', 'F_Seat', 'S_Chair'] as const,
    operatingDays: [
      'Saturday',
      'Sunday',
      'Monday',
      'Tuesday',
      'Thursday',
      'Friday',
    ] as const,
    fromCode: 'DA',
    toCode: 'CGP',
    intermediateCodes: ['COM'],
    distance: 321,
    estimatedDuration: 295,
    departureTime: '07:00',
    arrivalTime: '11:55',
    routeCode: 'DA-CGP-787',
  },
  {
    name: "Cox's Bazar Express",
    nameBn: 'কক্সবাজার এক্সপ্রেস',
    trainNumber: '814',
    trainType: 'Intercity' as const,
    description:
      "Demo reference overnight schedule — Dhaka to Cox's Bazar coastal service",
    coachClasses: ['AC_B', 'Snigdha', 'S_Chair'] as const,
    operatingDays: [
      'Saturday',
      'Sunday',
      'Monday',
      'Wednesday',
      'Thursday',
      'Friday',
    ] as const,
    fromCode: 'DA',
    toCode: 'CXB',
    intermediateCodes: ['CGP'],
    distance: 416,
    estimatedDuration: 510,
    departureTime: '22:30',
    arrivalTime: '07:00',
    routeCode: 'DA-CXB-814',
  },
  {
    name: 'Parabat Express',
    nameBn: 'পারাবত এক্সপ্রেস',
    trainNumber: '709',
    trainType: 'Intercity' as const,
    description: 'Demo reference schedule — Dhaka to Sylhet intercity service',
    coachClasses: ['AC_B', 'Snigdha', 'S_Chair', 'Shovon'] as const,
    operatingDays: [
      'Saturday',
      'Sunday',
      'Monday',
      'Wednesday',
      'Thursday',
      'Friday',
    ] as const,
    fromCode: 'DA',
    toCode: 'SYL',
    intermediateCodes: [],
    distance: 319,
    estimatedDuration: 390,
    departureTime: '06:30',
    arrivalTime: '13:00',
    routeCode: 'DA-SYL-709',
  },
  {
    name: 'Silkcity Express',
    nameBn: 'সিল্কসিটি এক্সপ্রেস',
    trainNumber: '753',
    trainType: 'Intercity' as const,
    description: 'Demo reference schedule — Dhaka to Rajshahi intercity service',
    coachClasses: ['Snigdha', 'S_Chair'] as const,
    operatingDays: [
      'Saturday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
    ] as const,
    fromCode: 'DA',
    toCode: 'RAJ',
    intermediateCodes: [],
    distance: 343,
    estimatedDuration: 350,
    departureTime: '14:30',
    arrivalTime: '20:20',
    routeCode: 'DA-RAJ-753',
  },
  {
    name: 'Sundarban Express',
    nameBn: 'সুন্দরবন এক্সপ্রেস',
    trainNumber: '725',
    trainType: 'Intercity' as const,
    description: 'Demo reference overnight schedule — Khulna to Dhaka intercity service',
    coachClasses: ['AC_B', 'Snigdha', 'S_Chair', 'Shovon'] as const,
    operatingDays: [
      'Saturday',
      'Sunday',
      'Monday',
      'Wednesday',
      'Thursday',
      'Friday',
    ] as const,
    fromCode: 'KHL',
    toCode: 'DA',
    intermediateCodes: [],
    distance: 382,
    estimatedDuration: 445,
    departureTime: '21:45',
    arrivalTime: '05:10',
    routeCode: 'KHL-DA-725',
  },
];

async function seedRailwayData(): Promise<void> {
  await connectDatabase();

  try {
    const stationMap = new Map<string, string>();

    for (const s of DEMO_STATIONS) {
      const doc = await StationModel.findOneAndUpdate(
        { code: s.code },
        { $setOnInsert: { ...s, isActive: true } },
        { upsert: true, new: true }
      );
      stationMap.set(s.code, String(doc._id));
    }
    console.log(`✅ Stations ensured: ${stationMap.size}`);

    const effectiveFrom = new Date('2026-01-01T00:00:00.000Z');

    for (const t of DEMO_TRAINS) {
      const trainDoc = await TrainModel.findOneAndUpdate(
        { trainNumber: t.trainNumber },
        {
          $setOnInsert: {
            name: t.name,
            nameBn: t.nameBn,
            trainNumber: t.trainNumber,
            trainType: t.trainType,
            description: t.description,
            coachClasses: [...t.coachClasses],
            operatingDays: [...t.operatingDays],
            isActive: true,
            dataSource: 'demo',
            lastVerifiedAt: null,
          },
        },
        { upsert: true, new: true }
      );

      const originId = stationMap.get(t.fromCode);
      const destId = stationMap.get(t.toCode);
      if (!originId || !destId) continue;

      const intermediateStations = t.intermediateCodes
        .map((code, index) => {
          const stId = stationMap.get(code);
          return stId ? { station: stId, sequence: index + 1 } : null;
        })
        .filter((x): x is { station: string; sequence: number } => x !== null);

      const routeDoc = await RouteModel.findOneAndUpdate(
        { routeCode: t.routeCode },
        {
          $setOnInsert: {
            train: trainDoc._id,
            originStation: originId,
            destinationStation: destId,
            intermediateStations,
            distance: t.distance,
            estimatedDuration: t.estimatedDuration,
            routeCode: t.routeCode,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );

      await ScheduleModel.findOneAndUpdate(
        {
          train: trainDoc._id,
          route: routeDoc._id,
          departureTime: t.departureTime,
          effectiveFrom,
        },
        {
          $setOnInsert: {
            train: trainDoc._id,
            route: routeDoc._id,
            departureStation: originId,
            arrivalStation: destId,
            departureTime: t.departureTime,
            arrivalTime: t.arrivalTime,
            journeyDuration: t.estimatedDuration,
            operatingDays: [...t.operatingDays],
            effectiveFrom,
            effectiveUntil: null,
            isActive: true,
            dataSource: 'demo',
            lastVerifiedAt: null,
          },
        },
        { upsert: true, new: true }
      );

      // Idempotently ensure a sample coach KA + 8 sample seats for each train
      const primaryClass = t.coachClasses[0];
      const coachDoc = await CoachModel.findOneAndUpdate(
        { train: trainDoc._id, coachCode: 'KA' },
        {
          $setOnInsert: {
            train: trainDoc._id,
            coachCode: 'KA',
            coachClass: primaryClass,
            totalSeats: 8,
            seatLayout: { rows: 2, columns: 4, aisleAfterColumn: 2 },
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );

      const sampleSeats = [
        { seatNumber: 'A1', seatType: 'Window', seatPosition: 'Window' },
        { seatNumber: 'A2', seatType: 'Aisle', seatPosition: 'Aisle' },
        { seatNumber: 'A3', seatType: 'Aisle', seatPosition: 'Aisle' },
        { seatNumber: 'A4', seatType: 'Window', seatPosition: 'Window' },
        { seatNumber: 'B1', seatType: 'Window', seatPosition: 'Window' },
        { seatNumber: 'B2', seatType: 'Aisle', seatPosition: 'Aisle' },
        { seatNumber: 'B3', seatType: 'Aisle', seatPosition: 'Aisle' },
        { seatNumber: 'B4', seatType: 'Window', seatPosition: 'Window' },
      ];

      for (const seat of sampleSeats) {
        await SeatModel.findOneAndUpdate(
          { coach: coachDoc._id, seatNumber: seat.seatNumber },
          {
            $setOnInsert: {
              coach: coachDoc._id,
              train: trainDoc._id,
              seatNumber: seat.seatNumber,
              seatType: seat.seatType,
              seatPosition: seat.seatPosition,
              isActive: true,
            },
          },
          { upsert: true, new: true }
        );
      }
    }

    console.log(
      `✅ Demo trains, routes, schedules, coaches, and seats ensured (${DEMO_TRAINS.length} trains, dataSource='demo').`
    );
  } finally {
    await disconnectDatabase();
  }
}

void seedRailwayData().catch((err) => {
  console.error('❌ Railway seed failed:', err);
  process.exit(1);
});

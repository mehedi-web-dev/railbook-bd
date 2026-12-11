import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it, mock } from 'node:test';

const { adminDataImportSchema, adminImportService } = await import(
  '../src/modules/admin/admin.import.js'
);
const { RouteModel } = await import('../src/modules/routes/route.model.js');
const { StationModel } = await import('../src/modules/stations/station.model.js');
const { TrainModel } = await import('../src/modules/trains/train.model.js');

describe('Phase 18 — Railway Data Provenance & Import Preview Safeguards', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it('1. validates versioned import template schema and provenance metadata', () => {
    const raw = fs.readFileSync(
      path.resolve(process.cwd(), 'data/verified-import-template.v1.json'),
      'utf8'
    );
    const json = JSON.parse(raw) as Record<string, unknown>;
    const parsed = adminDataImportSchema.safeParse({ body: json });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.body.provenance.dataStatus, 'demo');
      assert.equal(parsed.data.body.allowOverwrite, false);
    }
  });

  it('2. detects duplicate station codes, duplicate train numbers, and invalid route/schedule references in preview', async () => {
    mock.method(StationModel, 'find', () => ({
      lean: async () => [{ code: 'DA' }],
    }));
    mock.method(TrainModel, 'find', () => ({
      lean: async () => [{ trainNumber: '701' }],
    }));
    mock.method(RouteModel, 'find', () => ({
      lean: async () => [{ routeCode: 'CGP-DA' }],
    }));

    const report = await adminImportService.preview({
      provenance: {
        sourceName: 'Bangladesh Railway Official Timetable',
        sourceReference: 'https://railway.gov.bd/',
        verificationDate: '2026-12-11',
        verifiedBy: 'operator-1',
        effectiveDate: '2026-12-11',
        dataStatus: 'demo',
      },
      allowOverwrite: false,
      stations: [
        {
          code: 'DA',
          name: 'Dhaka',
          nameBn: 'ঢাকা',
          division: 'Dhaka',
          district: 'Dhaka',
          address: 'Kamalapur',
        },
      ],
      trains: [
        {
          trainNumber: '701',
          name: 'Suborno Express',
          nameBn: 'সুবর্ণ এক্সপ্রেস',
          trainType: 'Intercity',
          coachClasses: ['Snigdha'],
          operatingDays: ['Saturday'],
        },
      ],
      routes: [
        {
          routeCode: 'BAD-RT',
          trainNumber: '701',
          originCode: 'DA',
          destinationCode: 'UNKNOWN',
          distance: 320,
          estimatedDuration: 300,
        },
      ],
      schedules: [
        {
          trainNumber: '999',
          routeCode: 'BAD-RT',
          departureCode: 'DA',
          arrivalCode: 'DA',
          departureTime: '08:00',
          arrivalTime: '13:00',
          journeyDuration: 300,
          operatingDays: ['Saturday'],
        },
      ],
    });

    assert.equal(report.canApply, false);
    assert.equal(report.requiresOverwriteApproval, true);
    assert.deepEqual(report.duplicates.stationCodes, ['DA']);
    assert.deepEqual(report.duplicates.trainNumbers, ['701']);
    assert.ok(report.errors.some((e) => e.includes('UNKNOWN')));
    assert.ok(report.errors.some((e) => e.includes('999')));
    assert.ok(report.errors.some((e) => e.includes('identical')));
  });

  it('3. blocks apply() with 409 when duplicates exist and allowOverwrite is false', async () => {
    mock.method(StationModel, 'find', () => ({
      lean: async () => [{ code: 'DA' }],
    }));
    mock.method(TrainModel, 'find', () => ({
      lean: async () => [],
    }));
    mock.method(RouteModel, 'find', () => ({
      lean: async () => [],
    }));

    await assert.rejects(
      () =>
        adminImportService.apply(
          {
            provenance: {
              sourceName: 'Test Source',
              sourceReference: 'https://railway.gov.bd/',
              verificationDate: '2026-12-11',
              verifiedBy: 'operator-1',
              effectiveDate: '2026-12-11',
              dataStatus: 'demo',
            },
            allowOverwrite: false,
            stations: [
              {
                code: 'DA',
                name: 'Dhaka',
                nameBn: 'ঢাকা',
                division: 'Dhaka',
                district: 'Dhaka',
                address: 'Kamalapur',
              },
            ],
            trains: [],
            routes: [],
            schedules: [],
          },
          'admin-1',
          'admin@railbook.bd'
        ),
      /allowOverwrite=true/i
    );
  });
});

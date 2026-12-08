import { z } from 'zod';
import { diffDays, isValidIsoDate } from './dates';
import { GENDERS } from './types';

const label = z.string().trim().min(1).max(120);
const date = z.string().refine(isValidIsoDate, 'Use a valid yyyy-mm-dd date');
const nullableNumber = z.number().finite().nullable();
const collectorId = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);

export const snapshotLimit = 750 * 1024;

const snapshot = z.object({
  states: z.array(label).min(1),
  districts: z.array(z.object({ id: label, name: label, state: label }).strict()).min(1),
  facilities: z.array(z.object({
    id: label, code: label, name: label, district: label, state: label,
    target: z.number().int().positive().max(1_000_000),
  }).strict()).min(1),
  collectors: z.array(z.object({ id: collectorId, label }).strict()).min(1),
  records: z.array(z.object({
    id: label, state: label, district: label, facilityCode: label, collectorId, date,
    gender: z.enum(GENDERS), age: nullableNumber, systolic: nullableNumber,
    diastolic: nullableNumber, saltGrams: nullableNumber, bmi: nullableNumber,
    smoker: z.boolean().nullable(),
  }).strict()).min(1),
  start: date, end: date, asOf: date,
}).strict();

export function parseSnapshot(text: string) {
  if (new TextEncoder().encode(text).length > snapshotLimit) throw new Error('Snapshot is too large');
  const data = snapshot.parse(JSON.parse(text));
  const days = diffDays(data.start, data.end);
  if (days < 0 || days > 1_827 || data.asOf < data.start || diffDays(data.start, data.asOf) > 1_827) {
    throw new Error('Invalid fieldwork period');
  }

  const states = new Set(data.states);
  const districtKey = (state: string, district: string) => JSON.stringify([state, district]);
  const districts = new Set(data.districts.map(d => districtKey(d.state, d.name)));
  const facilities = new Map(data.facilities.map(f => [f.code, f]));
  const collectors = new Set(data.collectors.map(c => c.id));
  if (states.size !== data.states.length || districts.size !== data.districts.length ||
      facilities.size !== data.facilities.length || collectors.size !== data.collectors.length ||
      new Set(data.facilities.map(f => f.id)).size !== data.facilities.length ||
      new Set(data.districts.map(d => d.id)).size !== data.districts.length ||
      data.districts.some(d => !states.has(d.state)) ||
      data.facilities.some(f => !districts.has(districtKey(f.state, f.district)))) {
    throw new Error('Invalid survey geography or collectors');
  }
  for (const record of data.records) {
    const facility = facilities.get(record.facilityCode);
    if (!facility || facility.state !== record.state || facility.district !== record.district ||
        !collectors.has(record.collectorId)) {
      throw new Error('A record references an unknown facility or collector');
    }
  }
  return data;
}

import Dexie, { type Table } from 'dexie';
import type { Attempt, ScoreReport } from '../types';

/**
 * Local persistence. An attempt is written on every state change so that a
 * refresh, a crash or a closed laptop cannot lose a section in progress - and,
 * just as importantly, cannot be used to stop the clock, since the section's
 * deadline is stored as an absolute timestamp.
 */
class GreDb extends Dexie {
  attempts!: Table<Attempt, string>;
  reports!: Table<ScoreReport, string>;

  constructor() {
    super('gre-practice');
    this.version(1).stores({
      attempts: 'id, status, startedAt',
      reports: 'attemptId',
    });
  }
}

export const db = new GreDb();

/**
 * Records written before practice mode existed carry no `kind`. They were all
 * full mocks, so that is what they are read back as, rather than leaving the
 * field undefined for every consumer to guess at.
 */
function withKind<T extends { kind?: Attempt['kind'] }>(row: T): T {
  return row.kind ? row : { ...row, kind: 'mock' as const };
}

export async function saveAttempt(a: Attempt) {
  await db.attempts.put(a);
}

export async function loadInProgress(): Promise<Attempt | undefined> {
  const found = await db.attempts.where('status').equals('in_progress').first();
  return found ? withKind(found) : undefined;
}

export async function saveReport(r: ScoreReport) {
  await db.reports.put(r);
}

export async function allReports(): Promise<ScoreReport[]> {
  return (await db.reports.toArray()).map(withKind);
}

/** Reopen a finished attempt together with its report. */
export async function loadFinished(attemptId: string): Promise<{ attempt: Attempt; report: ScoreReport } | null> {
  const [attempt, report] = await Promise.all([
    db.attempts.get(attemptId),
    db.reports.get(attemptId),
  ]);
  return attempt && report ? { attempt: withKind(attempt), report: withKind(report) } : null;
}

export async function abandonAll() {
  const open = await db.attempts.where('status').equals('in_progress').toArray();
  await Promise.all(open.map((a) => db.attempts.put({ ...a, status: 'abandoned' })));
}

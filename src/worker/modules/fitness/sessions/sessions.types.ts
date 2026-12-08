import type {
  CalendarStatus,
  StoredStatus,
} from "@shared/domain/fitness/schedule";

export interface OccurrenceKey {
  scheduleId: string;
  originalDate: string;
}

export type OccurrencePatch = Partial<
  Pick<CreateSessionInput, "date" | "durationMinutes" | "note" | "status">
>;

export interface LastNote {
  date: string;
  note: string;
}

export interface SessionDetail {
  /** Null for an occurrence nobody has touched yet. */
  id: string | null;
  scheduleId: string | null;
  originalDate: string | null;
  trainingId: string | null;
  name: string;
  title: string | null;
  date: string;
  status: CalendarStatus;
  durationMinutes: number | null;
  note: string | null;
  /** The note from the last time this training was done. */
  previousNote: LastNote | null;
}

export interface CreateSessionInput {
  trainingId: string | null;
  title: string | null;
  date: string;
  status: StoredStatus;
  durationMinutes: number | null;
  note: string | null;
}

export interface OccurrenceInput extends OccurrenceKey, OccurrencePatch {}

export type UpdateSessionInput = Partial<CreateSessionInput>;

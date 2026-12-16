// Synthetic Hevy export for tests: the real header, invented rows (spec §11:
// the owner's real export is never committed).
export const HEADER =
  '"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"';

const row = (cells: (string | number)[]) => cells.map((c) => `"${String(c)}"`).join(',');

export const SAMPLE = [
  HEADER,
  row(['Push', '5 Dec 2026, 17:30', '5 Dec 2026, 18:40', 'felt good', 'Bench Press (Barbell)', '', 'pause reps', 0, 'warmup', 40, 10, '', '', '']),
  row(['Push', '5 Dec 2026, 17:30', '5 Dec 2026, 18:40', 'felt good', 'Bench Press (Barbell)', '', '', 1, 'normal', 80, 8, '', '', 8.5]),
  row(['Push', '5 Dec 2026, 17:30', '5 Dec 2026, 18:40', 'felt good', 'Bench Press (Barbell)', '', '', 2, 'failure', 80, 6, '', '', '']),
  row(['Push', '5 Dec 2026, 17:30', '5 Dec 2026, 18:40', 'felt good', 'Bench Press (Barbell)', '', '', 3, 'dropset', 60, 10, '', '', '']),
  row(['Push', '5 Dec 2026, 17:30', '5 Dec 2026, 18:40', '', 'Lateral Raise (Dumbbell)', '0', '', 0, 'normal', 10, 15, '', '', 9]),
  row(['Push', '5 Dec 2026, 17:30', '5 Dec 2026, 18:40', '', 'Triceps Rope Pushdown', '0', '', 0, 'normal', 25, 12, '', 0, '']),
  row(['Push', '5 Dec 2026, 17:30', '5 Dec 2026, 18:40', '', 'Plank', '', '', 0, 'normal', '', '', '', 60, '']),
  row(['Pull', '8 Dec 2026, 07:05', '8 Dec 2026, 08:00', '', 'Pull Up (Assisted)', '', '', 0, 'normal', 25, 8, '', '', '']),
  row(['Pull', '8 Dec 2026, 07:05', '8 Dec 2026, 08:00', '', 'Chin Up', '', '', 0, 'normal', '', 10, '', '', 10]),
].join('\n');

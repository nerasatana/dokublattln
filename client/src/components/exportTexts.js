export const plural = (n, one, many) => `${n.toLocaleString('de-DE')} ${n === 1 ? one : many}`;

export function durationText(ms) {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return plural(s, 'Sekunde', 'Sekunden');
  return plural(Math.round(s / 60), 'Minute', 'Minuten');
}

export function remainingText(job) {
  if (job.phase === 'finish') return 'Gleich fertig';
  if (job.progress < 0.03 || job.elapsedMs < 300) return 'Restzeit wird berechnet …';
  const remaining = (job.elapsedMs * (1 - job.progress)) / job.progress;
  if (remaining < 3000) return 'Gleich fertig';
  return `Noch etwa ${durationText(remaining)}`;
}

export function stepText(job) {
  if (job.phase === 'prepare') return 'Einträge und Fotos werden gesammelt …';
  if (job.phase === 'finish') return 'Inhaltsverzeichnis und Seitenzahlen werden eingetragen, Datei wird gespeichert …';
  return `Eintrag ${Math.min(job.entriesDone + 1, job.entriesTotal)} von ${job.entriesTotal} wird eingefügt`;
}

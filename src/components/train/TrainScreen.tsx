import { useEffect } from 'react';
import { useHashSubPath } from '../../app/useHashRoute.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { seedExercisesIfEmpty } from '../../storage/seed/exercises.ts';
import { Library } from './Library.tsx';

interface Props {
  db?: PoeDb;
  /** Sub-path below #/train; read from the URL when left out. */
  subPath?: string;
}

const SUB_LINKS = [
  ['library', 'Exercises'],
] as const;

export function TrainScreen({ db = getDb(), subPath }: Props) {
  const fromUrl = useHashSubPath();
  const path = (subPath ?? fromUrl).split('/');
  useEffect(() => {
    void seedExercisesIfEmpty(db);
  }, [db]);

  const view = path[0] ?? '';
  return (
    <section className="train">
      <h2>Train</h2>
      <nav aria-label="Train sections">
        <p style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', margin: '0 0 1rem' }}>
          <a href="#/train">Start</a>
          {SUB_LINKS.map(([href, label]) => (
            <a key={href} href={`#/train/${href}`} aria-current={view === href ? 'page' : undefined}>
              {label}
            </a>
          ))}
        </p>
      </nav>
      {view === 'library' ? <Library db={db} /> : <p>Start a workout, or set up your exercises.</p>}
    </section>
  );
}

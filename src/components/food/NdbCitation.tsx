/** The citation that the NutriDatabáze terms ask for (M3d plan §5, licence point 6). */
export function NdbCitation({ version }: { version: string }) {
  return (
    <p className="muted" lang="cs">
      Na základě dat z{' '}
      <a href="https://www.nutridatabaze.cz" target="_blank" rel="noreferrer">
        NutriDatabaze.cz
      </a>
      , verze {version}, ÚZEI, Praha
    </p>
  );
}

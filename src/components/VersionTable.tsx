import { conflictDiff } from './data-management/conflictText.ts';

const cell = { padding: '0.15rem 0.5rem', textAlign: 'left', verticalAlign: 'top', overflowWrap: 'anywhere' } as const;

interface Props {
  label: string;
  local: unknown;
  remote: unknown;
  /** Column headings of the two versions. */
  heads: readonly [local: string, remote: string];
}

/** The fields in which two versions of a record differ, side by side. */
export function VersionTable({ label, local, remote, heads }: Props) {
  return (
    <table aria-label={label} style={{ borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={cell}>Field</th>
          <th style={cell}>{heads[0]}</th>
          <th style={cell}>{heads[1]}</th>
        </tr>
      </thead>
      <tbody>
        {conflictDiff(local, remote).map((d) => (
          <tr key={d.field}>
            <td style={cell}>{d.field}</td>
            <td style={cell}>{d.local}</td>
            <td style={cell}>{d.remote}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { EvidenceMark, EvidenceText } from './EvidenceMark.tsx';
import { Info } from './Info.tsx';

afterEach(cleanup);

describe('EvidenceMark', () => {
  it('fills three steps for high, two for moderate, one for low and none for unknown', () => {
    const filled = (['high', 'moderate', 'low', 'unknown'] as const).map((level) => {
      const { container, unmount } = render(<EvidenceMark level={level} items={[{ reason: 'Why.' }]} />);
      const count = container.querySelectorAll('rect[fill="currentColor"]').length;
      expect(container.querySelectorAll('rect')).toHaveLength(3);
      unmount();
      return [level, count];
    });
    expect(Object.fromEntries(filled)).toEqual({ high: 3, moderate: 2, low: 1, unknown: 0 });
  });

  it('says the level and the reason after a tap', async () => {
    const user = userEvent.setup();
    render(<EvidenceMark level="low" items={[{ name: 'fat', reason: 'One small trial.' }]} />);
    expect(screen.queryByText(/One small trial/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Evidence low: fat' }));
    const sheet = within(screen.getByRole('dialog'));
    expect(sheet.getByRole('heading', { name: 'Evidence: low' })).toBeTruthy();
    expect(sheet.getByText(/One small trial/).textContent).toBe('Fat: One small trial.');
    await user.click(sheet.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('stands once for things of one level, else once per level with their names', () => {
    const rated = (name: string, evidence: 'low' | 'moderate') => ({ name, evidence, reason: name });
    const { container, rerender } = render(<EvidenceText of={[rated('energy', 'low'), rated('fat', 'low')]} />);
    expect(container.textContent).toBe('evidence ');
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Evidence low: energy, fat']);
    rerender(<EvidenceText of={[rated('energy', 'low'), rated('protein', 'moderate'), rated('fat', 'low')]} />);
    expect(container.textContent).toMatch(/^evidence: protein .*energy, fat/);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Evidence moderate: protein',
      'Evidence low: energy, fat',
    ]);
  });
});

describe('Info', () => {
  it('opens and closes its explanation', async () => {
    const user = userEvent.setup();
    render(
      <Info title="Estimated TDEE">
        <p>Long text.</p>
      </Info>,
    );
    expect(screen.queryByText('Long text.')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'About Estimated TDEE' }));
    expect(within(screen.getByRole('dialog', { name: 'Estimated TDEE' })).getByText('Long text.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

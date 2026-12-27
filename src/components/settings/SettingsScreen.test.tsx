// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createSettingsRepo } from '../../storage/repos/settingsRepo.ts';
import { DEFAULT_ENERGY_SETTINGS, DEFAULT_STRENGTH_SETTINGS } from '../../storage/schema/settings.ts';
import { freshDb } from '../../test/db.ts';
import { writeLastBackupAt } from '../download.ts';
import { backupValue } from './rowValues.ts';
import { SettingsScreen } from './SettingsScreen.tsx';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function setup(path: 'advanced' | 'training') {
  const db = freshDb();
  render(<SettingsScreen path={path} db={db} />);
  await screen.findByRole('button', { name: /^Save/ });
  return { repo: createSettingsRepo(db), user: userEvent.setup() };
}

describe('The list', () => {
  const row = (name: RegExp) => screen.findByRole('link', { name });

  it('shows the present value of each row and leads to its page', async () => {
    const db = freshDb();
    render(<SettingsScreen path="" db={db} />);
    expect((await row(/^Appearance Automatic, Standard$/)).getAttribute('href')).toBe('#/settings/appearance');
    expect((await row(/^Training RIR, 2\.5 kg, 2:00$/)).getAttribute('href')).toBe('#/settings/training');
    expect((await row(/^Sync off$/)).getAttribute('href')).toBe('#/settings/sync');
    expect((await row(/^Backup none from this device$/)).getAttribute('href')).toBe('#/settings/backup');
    expect((await row(/^Import Hevy, NutriDatabáze$/)).getAttribute('href')).toBe('#/settings/import');
    expect((await row(/^Advanced defaults$/)).getAttribute('href')).toBe('#/settings/advanced');
    // The version is the last row and has no page.
    const rows = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(rows.at(-1)).toMatch(/^Version /);
    expect(screen.getAllByRole('link')).toHaveLength(7);
    expect(screen.getByRole('link', { name: 'Back to Today' }).getAttribute('href')).toBe('#/today');
  });

  it('follows what is stored', async () => {
    const db = freshDb();
    const repo = createSettingsRepo(db);
    await repo.saveStrength({ ...DEFAULT_STRENGTH_SETTINGS, effortInput: 'rpe', loadStepKg: 1.25, defaultRestSec: 150 });
    await repo.saveEnergy({ ...DEFAULT_ENERGY_SETTINGS, legacyConfig: { calFloor: 1600 } });
    // 23:30 on the 25th in Prague; the screen is opened at 00:30.
    writeLastBackupAt(new Date('2026-12-25T22:30:00Z'));
    render(<SettingsScreen path="" db={db} now={new Date('2026-12-25T23:30:00Z')} timeZone="Europe/Prague" />);
    expect(await row(/^Training RPE, 1\.25 kg, 2:30$/)).toBeTruthy();
    expect(await row(/^Advanced custom config$/)).toBeTruthy();
    expect(await row(/^Backup yesterday$/)).toBeTruthy();
  });

  it('counts the days since the last backup by the calendar', () => {
    expect(backupValue('2026-12-26', '2026-12-26')).toBe('today');
    expect(backupValue('2026-12-31', '2027-01-01')).toBe('yesterday');
    expect(backupValue('2026-12-24', '2027-01-01')).toBe('8 days ago');
  });
});

describe('The pages', () => {
  it.each([
    ['appearance', 'Appearance'],
    ['training', 'Training'],
    ['sync', 'Sync'],
    ['backup', 'Backup'],
    ['import', 'Import'],
    ['advanced', 'Advanced'],
  ])('%s has its title and leads back to the list', (path, title) => {
    render(<SettingsScreen path={path} db={freshDb()} />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(title);
    expect(screen.getByRole('link', { name: 'Back to Settings' }).getAttribute('href')).toBe('#/settings');
  });

  it('shows the list for an address that does not exist', () => {
    render(<SettingsScreen path="nope" db={freshDb()} />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Settings');
  });
});

describe('Advanced', () => {
  it('saves an advanced override, badges it and resets it', async () => {
    const { repo, user } = await setup('advanced');
    expect(screen.queryByText(/· custom config/)).toBeNull();
    await user.type(screen.getByRole('textbox', { name: /Calorie target app floor/ }), '1600');
    expect(screen.getByText(/· custom config/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Save advanced settings' }));
    await waitFor(async () => {
      expect((await repo.getEnergy()).legacyConfig).toEqual({ calFloor: 1600 });
    });

    await user.click(await screen.findByRole('button', { name: 'Reset to defaults' }));
    expect(screen.getByRole('status').textContent).toMatch(/Save to apply/);
    await user.click(screen.getByRole('button', { name: 'Save advanced settings' }));
    await waitFor(async () => {
      expect((await repo.getEnergy()).legacyConfig).toEqual({});
    });
  });

  it('labels the fat values as conventions and notes a value below the 0.8 g/kg minimum', async () => {
    const { user } = await setup('advanced');
    expect(screen.queryByText(/Fat minimum/)).toBeNull();
    expect(screen.getAllByText(/Trenda default \(convention\)\. The 0\.8 g\/kg minimum is a nutritional constraint/)).toHaveLength(4);
    const field = screen.getByRole('textbox', { name: /Fat, bulk, rest day/ });
    const belowNote = () => screen.queryByText(/Below the 0\.8 g\/kg nutritional minimum/);
    expect(belowNote()).toBeNull();
    await user.type(field, '0.79');
    expect(belowNote()).toBeTruthy();
    await user.clear(field);
    await user.type(field, '0.8');
    expect(belowNote()).toBeNull();
    await user.clear(field);
    await user.type(field, '1.1');
    expect(belowNote()).toBeNull();
  });
});

describe('Strength settings', () => {
  it('saves effort input, a 1.25 kg load step and the default rest', async () => {
    const { repo, user } = await setup('training');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Effort input' }), 'rpe');
    await user.selectOptions(screen.getByRole('combobox', { name: /Load step/ }), '1.25');
    const rest = screen.getByRole('textbox', { name: /Default rest/ });
    await user.clear(rest);
    await user.type(rest, '150');
    await user.click(screen.getByRole('button', { name: 'Save strength settings' }));
    await screen.findByText('Strength settings saved.');
    expect(await repo.getStrength()).toMatchObject({ effortInput: 'rpe', loadStepKg: 1.25, defaultRestSec: 150, hardSetMaxRir: 4 });
  });

  it('rejects a rest that is out of range and saves nothing', async () => {
    const { repo, user } = await setup('training');
    const rest = screen.getByRole('textbox', { name: /Default rest/ });
    await user.clear(rest);
    await user.type(rest, '5');
    await user.click(screen.getByRole('button', { name: 'Save strength settings' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/defaultRestSec/);
    await waitFor(async () => {
      expect((await repo.getStrength()).defaultRestSec).toBe(120);
    });
  });
});

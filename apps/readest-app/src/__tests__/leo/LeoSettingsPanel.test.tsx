import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const saveViewSettings = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('@/helpers/settings', () => ({ saveViewSettings }));
vi.mock('@/context/EnvContext', () => ({ useEnv: () => ({ envConfig: {}, appService: null }) }));
vi.mock('@/hooks/useTranslation', () => ({ useTranslation: () => (key: string) => key }));
vi.mock('@/app/reader/hooks/useCapturedTurn', () => ({ applyPageTurnAttributes: vi.fn() }));
const applyBackgroundTexture = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/useBackgroundTexture', () => ({
  useBackgroundTexture: () => ({ applyBackgroundTexture }),
}));

import LeoSettingsPanel from '@/leo/LeoSettingsPanel';
import { useSettingsStore } from '@/store/settingsStore';
import { useThemeStore } from '@/store/themeStore';
import type { SystemSettings } from '@/types/settings';

const saved = (key: string) =>
  saveViewSettings.mock.calls.filter((call) => call[2] === key).map((call) => call[3]);

beforeEach(() => {
  saveViewSettings.mockClear();
  useSettingsStore.setState({
    isSettingsDialogOpen: true,
    settings: {
      globalViewSettings: {
        defaultFont: 'Serif',
        serifFont: 'Literata',
        overrideFont: true,
        defaultFontSize: 18,
        fontWeight: 400,
        lineHeight: 1.6,
        marginLeftPx: 24,
        isEink: false,
        animated: true,
        maxColumnCount: 2,
      },
    } as unknown as SystemSettings,
  });
});
afterEach(cleanup);

describe('LeoSettingsPanel', () => {
  it('applies a theme with its paper to the reader and the library', async () => {
    render(<LeoSettingsPanel bookKey='' />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Do Paper/ }));
    });
    expect(useThemeStore.getState().readerThemeColor).toBe('leo-dopaper');
    expect(useThemeStore.getState().libraryThemeColor).toBe('leo-dopaper');
    expect(saved('backgroundTextureId')).toEqual(['leo-fibre']);
    const call = saveViewSettings.mock.calls.find(([, , key]) => key === 'backgroundTextureId')!;
    expect(call[5]).not.toBe(false);
  });

  it('restyles the page when only the font family changes', async () => {
    render(<LeoSettingsPanel bookKey='' />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Lora' }));
    });
    const call = saveViewSettings.mock.calls.find(([, , key]) => key === 'serifFont')!;
    expect(call[3]).toBe('Lora');
    expect(call[5]).not.toBe(false);
  });

  it("goes back to the book's own font", async () => {
    render(<LeoSettingsPanel bookKey='' />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Book Font' }));
    });
    expect(saved('overrideFont')).toEqual([false]);
    expect(saved('serifFont')).toEqual([]);
  });

  it('saves a slider drag once, even when the panel closes at once', async () => {
    const { unmount } = render(<LeoSettingsPanel bookKey='' />);
    const slider = screen.getByRole('slider', { name: 'Font Size' });
    fireEvent.change(slider, { target: { value: '20' } });
    fireEvent.change(slider, { target: { value: '22' } });
    unmount();
    expect(saved('defaultFontSize')).toEqual([22]);
  });

  it('turns the paper texture off on e-ink', async () => {
    render(<LeoSettingsPanel bookKey='' />);
    fireEvent.click(screen.getByRole('button', { name: 'PDF, E-ink' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Black and White' }));
    });
    expect(saved('isEink')).toEqual([true]);
    expect(saved('backgroundTextureId')).toEqual(['none']);
    expect(useThemeStore.getState().readerThemeColor).toBe('contrast');
  });
});

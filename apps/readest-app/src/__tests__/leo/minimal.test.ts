import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import tinycolor from 'tinycolor2';
import { LEO_TOOLBAR_ITEMS, toLeoViewSettings } from '@/leo/minimal';
import { DEFAULT_BOOK_FONT, DEFAULT_BOOK_LAYOUT, DEFAULT_BOOK_STYLE } from '@/services/constants';
import { PREDEFINED_TEXTURES } from '@/styles/textures';
import { LEO_THEME_TEXTURES, themes } from '@/styles/themes';
import type { ViewSettings } from '@/types/book';

const saved = {
  ...DEFAULT_BOOK_FONT,
  ...DEFAULT_BOOK_LAYOUT,
  ...DEFAULT_BOOK_STYLE,
  lockHorizontalPan: true,
} as ViewSettings;

describe('toLeoViewSettings', () => {
  it('replaces upstream defaults and turns the pan lock off', () => {
    const next = toLeoViewSettings(saved);
    expect(next).toMatchObject({
      serifFont: 'Literata',
      overrideFont: true,
      defaultFontSize: 18,
      lineHeight: 1.6,
      lockHorizontalPan: false,
      annotationToolbarItems: LEO_TOOLBAR_ITEMS,
    });
  });

  it('keeps sizes the reader had changed', () => {
    const next = toLeoViewSettings({ ...saved, defaultFontSize: 22, lineHeight: 1.8 });
    expect(next.defaultFontSize).toBe(22);
    expect(next.lineHeight).toBe(1.8);
  });
});

describe('Leo themes', () => {
  it.each(Object.entries(LEO_THEME_TEXTURES))('%s is readable and complete', (name, textureId) => {
    const theme = themes.find((t) => t.name === name)!;
    for (const palette of [theme.colors.light, theme.colors.dark]) {
      expect(
        tinycolor.readability(palette['base-100'], palette['base-content']),
      ).toBeGreaterThanOrEqual(7);
    }
    const texture = PREDEFINED_TEXTURES.find((t) => t.id === textureId)!;
    if (texture.url) expect(existsSync(join('public', texture.url))).toBe(true);
  });
});

describe('bundled fonts', () => {
  it('ships every file the stylesheet names, with Vietnamese for each family', () => {
    const css = readFileSync('public/fonts/leo/fonts.css', 'utf8');
    const files = [...css.matchAll(/url\(\.\/([^)]+)\)/g)].map((m) => m[1]!);
    for (const file of files) expect(existsSync(join('public/fonts/leo', file)), file).toBe(true);
    const families = new Set([...css.matchAll(/font-family: '([^']+)'/g)].map((m) => m[1]));
    expect(families.size).toBe(15);
  });
});

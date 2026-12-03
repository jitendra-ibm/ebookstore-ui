import { createAppTheme, type ThemeMode } from '@/theme';

// WCAG 2.1 relative luminance and contrast ratio.
function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe.each<ThemeMode>(['dark', 'light'])('%s theme colour contrast (WCAG AA)', (mode) => {
  const { palette } = createAppTheme(mode);
  const surfaces = [palette.background.default, palette.background.paper];

  it.each(surfaces)('primary colour is readable as text on %s (4.5:1)', (surface) => {
    expect(contrast(palette.primary.main, surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('text on a filled primary button is readable (4.5:1)', () => {
    expect(contrast(palette.primary.contrastText, palette.primary.main)).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it.each(surfaces)('rating stars are visible on %s (3:1 for graphics)', (surface) => {
    const stars = createAppTheme(mode).components?.MuiRating?.styleOverrides?.iconFilled as {
      color: string;
    };
    expect(contrast(stars.color, surface)).toBeGreaterThanOrEqual(3);
  });
});

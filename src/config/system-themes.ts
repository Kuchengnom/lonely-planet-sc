/**
 * Per-system color themes.
 *
 * Each star system has its own color world, applied site-wide by setting
 * `data-system` on the <html> element (see the layouts). The matching
 * token overrides live in src/styles/design-system.css.
 *
 * - Stanton: blue / white-grey — the :root default, no override needed.
 * - Pyro: red / orange.
 * - Nyx: green-blue (teal).
 *
 * Anything unrecognised (e.g. a future system such as Castra) falls back
 * to Stanton, the default theme.
 */

export type SystemTheme = 'stanton' | 'pyro' | 'nyx';

/**
 * Map a frontmatter `system` string to a theme slug.
 *
 * POI and tour pages use values like "Stanton", "Pyro (Asteroid Belt)" or
 * "Nyx"; system overview pages use descriptive strings instead —
 * "UEE Corporate Territory" (Stanton), "Frontier Territory" (Pyro),
 * "The Lawless Fringe" (Nyx). Matching is case-insensitive and
 * substring-based so all of these resolve correctly.
 */
export function getSystemTheme(system: string | undefined | null): SystemTheme {
  const value = (system ?? '').toLowerCase();

  if (value.includes('pyro') || value.includes('frontier')) {
    return 'pyro';
  }
  if (value.includes('nyx') || value.includes('lawless fringe')) {
    return 'nyx';
  }
  // "stanton", "uee corporate" and anything else: Stanton is the default.
  return 'stanton';
}

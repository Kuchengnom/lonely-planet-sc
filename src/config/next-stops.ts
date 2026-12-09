/**
 * Curated "next stop" orderings for the site footer.
 *
 * These mirror the order of the index pages — do NOT invent new entries here:
 * - PHDS_ORDER mirrors src/pages/phds/index.astro (the PHDS index list).
 * - TOUR_ORDER mirrors src/pages/tours/index.astro (the tours index list).
 * If an index page is reordered, update the matching list here too.
 * hrefs are site-relative (no base prefix); layouts prepend BASE_URL.
 */

export interface NextStopEntry {
  href: string;
  title: string;
  system: string;
}

export const PHDS_ORDER: NextStopEntry[] = [
  { href: 'stanton/phds/locations/daymar-biodome/', title: 'Daymar Bio-Dome Remnants', system: 'Stanton' },
  { href: 'stanton/phds/locations/orison-catwalks/', title: 'Orison\'s Secret Cloud-Layer Catwalks', system: 'Stanton' },
  { href: 'stanton/phds/locations/yela-cryo-asteroid/', title: 'Yela\'s Cryo-Asteroid Formations', system: 'Stanton' },
  { href: 'stanton/phds/locations/area18-tram-vistas/', title: 'Area18 Transit Tram Vistas', system: 'Stanton' },
  { href: 'stanton/phds/locations/port-tressler-under-hangar/', title: 'Port Tressler\'s Under-Hangar Vistas', system: 'Stanton' },
  { href: 'stanton/phds/locations/microtech-ice-caves/', title: 'Northern Wastes Ice Cave Complex', system: 'Stanton' },
  { href: 'stanton/phds/locations/new-babbage-ice/', title: 'New Babbage Frozen Canal Ice Walls', system: 'Stanton' },
  { href: 'stanton/phds/locations/pyro-vi-crashed-constellation/', title: 'Terminus Crashed Constellation Phoenix', system: 'Pyro' },
  { href: 'pyro/phds/locations/pyro1-crashed-vanguard/', title: 'Pyro I Crashed Vanguard Wreck', system: 'Pyro' },
  { href: 'arccorp/phds/locations/wala-moon-surface/', title: 'Wala Moon — Deformed Surface', system: 'Stanton' },
  { href: 'pyro/phds/locations/bloom-abandoned-mining/', title: 'Bloom Abandoned Mining Sites', system: 'Pyro' },
  { href: 'pyro/phds/locations/frozen-city-ruins/', title: 'The Frozen City', system: 'Pyro' },
  { href: 'pyro/phds/locations/pyro-i-distortion-storm-edge/', title: 'Pyro I Distortion Storm Edge', system: 'Pyro' },
  { href: 'pyro/phds/locations/ruin-station-observation/', title: 'Ruin Station Orbital Observation Post', system: 'Pyro' },
  { href: 'pyro/phds/locations/sacrens-plot/', title: 'Sacren\'s Plot', system: 'Pyro' },
  { href: 'arccorp/phds/locations/the-underground/', title: 'The Underground — ArcCorp\'s Hidden City', system: 'Stanton' },
  { href: 'arccorp/phds/locations/vault-7/', title: 'ArcCorp Vault 7 — The Company\'s Safest Secret', system: 'Stanton' },
  { href: 'nyx/phds/locations/levski/', title: 'Levski — The People\'s Alliance Settlement', system: 'Nyx' },
  { href: 'nyx/phds/locations/peoples-service-stations/', title: 'People\'s Service Stations', system: 'Nyx' },
];

export const TOUR_ORDER: NextStopEntry[] = [
  { href: 'tours/microtech-ridge-run/', title: 'MicroTech Ridge Run', system: 'Stanton' },
  { href: 'tours/nyx-levski-approach/', title: 'Nyx: Levski Approach', system: 'Nyx' },
  { href: 'tours/hurston-levski-circuit/', title: 'Hurston Levski Circuit', system: 'Stanton' },
  { href: 'tours/pyro-i-volcanic-sweep/', title: 'Pyro I Volcanic Sweep', system: 'Pyro' },
  { href: 'tours/arccorp-surface-underworld/', title: 'ArcCorp Surface Underworld', system: 'Stanton' },
  { href: 'tours/crusader-belt-survey/', title: 'Crusader Belt Survey', system: 'Stanton' },
];

/** System overview paths, in the homepage's edition order. */
export const SYSTEM_OVERVIEWS = [
  { theme: 'stanton', label: 'Stanton', path: 'stanton/' },
  { theme: 'pyro', label: 'Pyro', path: 'pyro/' },
  { theme: 'nyx', label: 'Nyx', path: 'nyx/' },
] as const;

/**
 * Find the next entry in the same system after the current page.
 * `currentPath` is the site-relative path without base prefix or leading
 * slash, e.g. "stanton/phds/locations/daymar-biodome/".
 * Returns null when the page is not in the list or is the last of its system.
 */
export function getNextInSystem(
  order: NextStopEntry[],
  currentPath: string,
): NextStopEntry | null {
  const path = currentPath.replace(/^\/+/, '');
  const idx = order.findIndex((e) => e.href === path);
  if (idx < 0) return null;
  const current = order[idx];
  for (let i = idx + 1; i < order.length; i++) {
    if (order[i].system === current.system) return order[i];
  }
  return null;
}

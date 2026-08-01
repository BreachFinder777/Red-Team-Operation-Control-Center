// ============================================================
// Design tokens — Red Team Operations Center
// Chrome: near-monochrome warm industrial. Color = meaning.
// ============================================================

export const colors = {
  // Surfaces
  ink: '#101214',      // page background
  panel: '#16181b',    // grouped surface (nav, terminal, tables, modals)
  raised: '#1d2126',   // hover / active surface
  // Lines
  edge: '#2b2f34',     // 1px functional borders / dividers
  // Text
  paper: '#e6e4df',    // primary text (warm, not slate)
  mute: '#8b8a85',     // secondary text
  faint: '#55524d',    // tertiary / placeholders
  // The single accent — targeting / active / focus / status
  signal: '#e6b800',
} as const;

// Severity = data semantics, deliberately industrial & muted
export const sev = {
  critical: '#e04a3a',
  high: '#e0832d',
  medium: '#c9a227',
  low: '#4d8f6a',
  info: '#7d7d79',
} as const;

export type SeverityKey = keyof typeof sev;

export const rating = {
  critical: sev.critical,
  high: sev.high,
  medium: sev.medium,
  low: sev.low,
  info: sev.info,
  None: colors.faint,
  unknown: colors.faint,
} as const;

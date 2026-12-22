/**
 * Seasonal theme helper.
 * Active December 1–25; automatically disables after December 25.
 */
export function isXmasSeason(now: Date = new Date()): boolean {
  const month = now.getMonth(); // 11 = December
  const day = now.getDate();
  return month === 11 && day >= 1 && day <= 25;
}

export const XmasColors = {
  crimson: '#E11D48',
  pine: '#10B981',
  gold: '#F59E0B',
  snow: 'rgba(255, 255, 255, 0.85)',
  glowCrimson: 'rgba(225, 29, 72, 0.18)',
  glowPine: 'rgba(16, 185, 129, 0.16)',
};

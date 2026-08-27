/**
 * Formats duration in minutes into human-readable Days, Hours, and Minutes string.
 * Example:
 *   formatDurationHuman(45) -> "45m"
 *   formatDurationHuman(135) -> "2h 15m"
 *   formatDurationHuman(1500) -> "1d 1h 0m"
 *   formatDurationHuman(2940) -> "2d 1h 0m"
 */
export const formatDurationHuman = (totalMinutes) => {
  if (totalMinutes === null || totalMinutes === undefined || isNaN(totalMinutes)) {
    return '0m';
  }
  const mins = Math.round(Number(totalMinutes));
  if (mins <= 0) return '0m';

  const days = Math.floor(mins / 1440); // 24 * 60 = 1440
  const remainingMins = mins % 1440;
  const hours = Math.floor(remainingMins / 60);
  const finalMins = remainingMins % 60;

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (finalMins > 0 || parts.length === 0) parts.push(`${finalMins}m`);

  return parts.join(' ');
};

/**
 * Formats ETA ISO timestamp or date into formatted time string with remaining duration breakdown.
 * Example:
 *   formatEtaHuman("2026-08-16T14:30:00Z", 135) -> "14:30 (2h 15m left)"
 */
export const formatEtaHuman = (etaIso, remainingMins) => {
  if (!etaIso) return '--:--';
  try {
    const timeStr = new Date(etaIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (remainingMins !== undefined && remainingMins !== null) {
      return `${timeStr} (${formatDurationHuman(remainingMins)} remaining)`;
    }
    return timeStr;
  } catch (e) {
    return '--:--';
  }
};

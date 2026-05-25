import { ConstraintSettings } from "../types";

/**
 * Calculates the exact clock time interval for a given lesson period (1-indexed).
 * Includes standard Indonesian school breaks:
 * - 20 minutes break after Period 4
 * - 15 minutes break after Period 7
 * 
 * @param jamKe Period number (1, 2, 3...)
 * @param dayName Name of the day (e.g. "Senin")
 * @param settings Current ConstraintSettings object
 * @returns Time range string (e.g. "07:00 - 07:45")
 */
export function getPeriodTimeRange(jamKe: number, dayName: string, settings: ConstraintSettings): string {
  const jamMulaiStr = settings.jamMulai || "07:00";
  const durasiPerHari = settings.durasiPerHari || {};
  const durasiMenit = durasiPerHari[dayName] !== undefined ? durasiPerHari[dayName] : 45; // Default 45 Menit

  const [startH, startM] = jamMulaiStr.split(":").map(Number);
  let totalMinutes = (isNaN(startH) ? 7 : startH) * 60 + (isNaN(startM) ? 0 : startM);

  for (let i = 1; i <= jamKe; i++) {
    const periodStart = totalMinutes;
    const periodEnd = periodStart + durasiMenit;
    
    if (i === jamKe) {
      const formatTime = (min: number) => {
        const h = Math.floor(min / 60) % 24;
        const m = min % 60;
        return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      };
      return `${formatTime(periodStart)} - ${formatTime(periodEnd)}`;
    }

    totalMinutes = periodEnd;
    
    // Default Indonesian high school breaks
    if (i === 4) {
      totalMinutes += 20; // 20 menit istirahat pertama
    } else if (i === 7) {
      totalMinutes += 15; // 15 menit istirahat kedua
    }
  }
  
  return "";
}

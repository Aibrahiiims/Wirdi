/**
 * إرجاع مفتاح اليوم بالتوقيت المحلي للجهاز بصيغة YYYY-MM-DD
 */
export function getLocalDateKey(timestamp: number = Date.now()): string {
  const d = new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatArabicDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(date);
}

export function formatArabicTime(timestamp: number): string {
  return new Intl.DateTimeFormat('ar-EG', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(timestamp));
}

export function formatDurationArabic(durationMs: number): string {
  if (durationMs < 1000) return 'أقل من ثانية';
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} س`);
  if (minutes > 0) parts.push(`${minutes} د`);
  if (seconds > 0 && hours === 0) parts.push(`${seconds} ث`);
  return parts.join(' و ');
}

export function getTimeGreeting(timestamp: number = Date.now()): string {
  const hour = new Date(timestamp).getHours();
  if (hour >= 4 && hour < 12) return 'صباح الخير';
  if (hour >= 12 && hour < 17) return 'طاب يومك';
  return 'مساء الخير';
}

export function getDateRangeKeys(daysBack: number, endTimestamp: number = Date.now()): string[] {
  const keys: string[] = [];
  const base = new Date(endTimestamp);
  for (let i = daysBack - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    keys.push(getLocalDateKey(d.getTime()));
  }
  return keys;
}

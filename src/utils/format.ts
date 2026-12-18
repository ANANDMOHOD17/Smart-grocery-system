const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

export function formatINR(amount: number | string | null | undefined, whole = false): string {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return whole ? '₹0' : '₹0.00';
  return whole ? inrWholeFormatter.format(num) : inrFormatter.format(num);
}

export function formatNumberIN(value: number | string | null | undefined): string {
  const num = Number(value || 0);
  if (Number.isNaN(num)) return '0';
  return inNumberFormatter.format(num);
}

function parseDateInput(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  const trimmed = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T12:00:00+05:30`);
  }
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed.replace(' ', 'T')}+05:30`);
  }
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Formats date as DD-MM-YYYY in Asia/Kolkata timezone
 */
export function formatDateIN(value: string | Date | null | undefined): string {
  const d = parseDateInput(value);
  if (!d) return value ? String(value) : '—';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(d);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.day}-${map.month}-${map.year}`;
}

/**
 * Formats time in 12-hour format (e.g. 09:35 PM) in Asia/Kolkata timezone
 */
export function formatTimeIN(value: string | Date | null | undefined): string {
  const d = parseDateInput(value);
  if (!d) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
    .format(d)
    .toUpperCase();
}

/**
 * Formats date & time as DD-MM-YYYY, hh:mm AM/PM in Asia/Kolkata
 */
export function formatDateTimeIN(value: string | Date | null | undefined): string {
  const d = parseDateInput(value);
  if (!d) return value ? String(value) : '—';
  return `${formatDateIN(d)}, ${formatTimeIN(d)}`;
}

export function getTodayIST(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getGreetingIST(): string {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  }).format(new Date());
  const h = Number(hourStr);
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

/**
 * Formats and neutralizes CSV cells against spreadsheet formula injection (=, +, -, @, tab, CR)
 */
export function toCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const isNegativeNumber = /^-\d+(\.\d+)?$/.test(raw.trim());
  const safe = !isNegativeNumber && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

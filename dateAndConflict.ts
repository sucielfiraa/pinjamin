import type { AsetItem, JadwalAsetItem, PeminjamanItem, StatusPeminjaman } from '../types';

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function formatTanggalIndonesia(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTanggalSingkat(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function getWeekDates(baseDateStr: string): { dateStr: string; dayLabel: string; shortDate: string }[] {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  const day = base.getDay(); // 0=Sun .. 6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMonday);

  const dayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const result: { dateStr: string; dayLabel: string; shortDate: string }[] = [];

  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const yy = cur.getFullYear();
    const mm = String(cur.getMonth() + 1).padStart(2, '0');
    const dd = String(cur.getDate()).padStart(2, '0');
    const ds = `${yy}-${mm}-${dd}`;
    result.push({
      dateStr: ds,
      dayLabel: dayNames[i],
      shortDate: `${dd}/${mm}`,
    });
  }
  return result;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function isBookingOverdue(booking: Pick<PeminjamanItem, 'status' | 'tanggalPinjam' | 'jamSelesai'>): boolean {
  if (booking.status !== 'dipinjam' && booking.status !== 'disetujui') return false;
  const today = getTodayDateString();
  if (booking.tanggalPinjam < today) return true;
  if (booking.tanggalPinjam === today) {
    return booking.jamSelesai < getCurrentTimeString();
  }
  return false;
}

export const BLOCKING_STATUSES: ReadonlySet<StatusPeminjaman> = new Set([
  'menunggu',
  'disetujui',
  'dipinjam',
]);

export interface SuggestedSlot {
  jamMulai: string;
  jamSelesai: string;
  sisaStok: number;
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  sisaStok: number;
  maxUsed: number;
  conflictingSlots: JadwalAsetItem[];
  suggestedSlots: SuggestedSlot[];
  message: string | null;
}

/**
 * Mengecek bentrok jadwal (dan sisa stok untuk kategori alat) pada aset & tanggal yang sama.
 */
export function checkScheduleConflict(params: {
  asset: AsetItem;
  tanggalPinjam: string;
  jamMulai: string;
  jamSelesai: string;
  jumlahPinjam: number;
  schedules: JadwalAsetItem[];
  excludeBookingId?: string;
}): ConflictCheckResult {
  const { asset, tanggalPinjam, jamMulai, jamSelesai, jumlahPinjam, schedules, excludeBookingId } = params;
  const reqStart = timeToMinutes(jamMulai);
  const reqEnd = timeToMinutes(jamSelesai);

  const sameDayActive = schedules.filter(
    (s) =>
      s.idAset === asset.id &&
      s.tanggalPinjam === tanggalPinjam &&
      BLOCKING_STATUSES.has(s.status) &&
      s.id !== excludeBookingId
  );

  const computeUsageInWindow = (winStart: number, winEnd: number) => {
    const overlapping = sameDayActive.filter((s) => {
      const sStart = timeToMinutes(s.jamMulai);
      const sEnd = timeToMinutes(s.jamSelesai);
      return sStart < winEnd && winStart < sEnd;
    });

    if (overlapping.length === 0) {
      return { maxUsed: 0, overlapping: [] as JadwalAsetItem[] };
    }

    // Sweep-line di titik batas waktu untuk mencari pemakaian bersamaan tertinggi
    const points = new Set<number>([winStart, winEnd]);
    for (const s of overlapping) {
      const sStart = Math.max(winStart, timeToMinutes(s.jamMulai));
      const sEnd = Math.min(winEnd, timeToMinutes(s.jamSelesai));
      if (sStart < sEnd) {
        points.add(sStart);
        points.add(sEnd);
      }
    }
    const sorted = Array.from(points).sort((a, b) => a - b);
    let maxUsed = 0;

    for (let i = 0; i < sorted.length - 1; i++) {
      const mid = (sorted[i] + sorted[i + 1]) / 2;
      let usedAtMid = 0;
      for (const s of overlapping) {
        const sStart = timeToMinutes(s.jamMulai);
        const sEnd = timeToMinutes(s.jamSelesai);
        if (sStart < mid && mid < sEnd) {
          usedAtMid += asset.kategori === 'ruangan' ? 1 : s.jumlahPinjam;
        }
      }
      if (usedAtMid > maxUsed) {
        maxUsed = usedAtMid;
      }
    }

    return { maxUsed, overlapping };
  };

  const capacity = asset.kategori === 'ruangan' ? 1 : asset.jumlah;
  const requestedQty = asset.kategori === 'ruangan' ? 1 : jumlahPinjam;
  const { maxUsed, overlapping } = computeUsageInWindow(reqStart, reqEnd);
  const sisaStok = Math.max(0, capacity - maxUsed);
  const hasConflict = sisaStok < requestedQty;

  if (!hasConflict) {
    return {
      hasConflict: false,
      sisaStok,
      maxUsed,
      conflictingSlots: [],
      suggestedSlots: [],
      message: null,
    };
  }

  // Cari hingga 3 saran slot waktu lain di hari yang sama dengan durasi yang sama
  const duration = Math.max(30, reqEnd - reqStart);
  const openMin = 7 * 60; // 07:00
  const closeMin = 21 * 60; // 21:00
  const suggestedSlots: SuggestedSlot[] = [];

  for (let start = openMin; start + duration <= closeMin; start += 30) {
    if (start === reqStart) continue;
    const end = start + duration;
    const check = computeUsageInWindow(start, end);
    const avail = Math.max(0, capacity - check.maxUsed);
    if (avail >= requestedQty) {
      // Hindari saran yang saling berhimpitan rapat jika sudah ada saran dekat
      const last = suggestedSlots[suggestedSlots.length - 1];
      if (!last || start >= timeToMinutes(last.jamMulai) + 60) {
        suggestedSlots.push({
          jamMulai: minutesToTime(start),
          jamSelesai: minutesToTime(end),
          sisaStok: avail,
        });
      }
      if (suggestedSlots.length >= 3) break;
    }
  }

  const slotList = overlapping.map((s) => `${s.jamMulai}–${s.jamSelesai}`).join(', ');
  const message =
    asset.kategori === 'ruangan'
      ? `Ruangan sudah dipesan pada jam ${slotList} di tanggal ${formatTanggalIndonesia(tanggalPinjam)}.`
      : `Stok tidak mencukupi pada jam ${jamMulai}–${jamSelesai} (sisa ${sisaStok} dari ${capacity} unit, diminta ${requestedQty} unit). Slot terpakai: ${slotList}.`;

  return {
    hasConflict: true,
    sisaStok,
    maxUsed,
    conflictingSlots: overlapping,
    suggestedSlots,
    message,
  };
}

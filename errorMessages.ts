export function getReadableErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const raw = err.message;
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
    if (parsed.error) {
      if (parsed.error.includes('Quota exceeded')) {
        return 'Kuota harian database tercapai. Silakan coba lagi besok.';
      }
      if (parsed.error.includes('Missing or insufficient permissions')) {
        return 'Izin akses ditolak. Pastikan Anda masuk menggunakan akun dengan peran yang sesuai.';
      }
      return parsed.error;
    }
  } catch {
    // Bukan JSON terstruktur
  }
  return raw || fallback;
}

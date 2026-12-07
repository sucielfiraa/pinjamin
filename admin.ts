/**
 * Konfigurasi daftar email Admin awal (petugas/laboran kampus).
 * Tambahkan email Google resmi petugas/laboran di daftar ini agar otomatis
 * mendapatkan peran 'admin' saat pertama kali masuk.
 * Catatan: Daftar yang sama juga harus disinkronkan dengan `isBootstrappedAdmin()`
 * pada file `firestore.rules`.
 */
export const ADMIN_EMAILS: readonly string[] = [
  'sucielfiraa@gmail.com',
];

export function isConfiguredAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return ADMIN_EMAILS.some((adminEmail) => adminEmail.toLowerCase() === normalized);
}

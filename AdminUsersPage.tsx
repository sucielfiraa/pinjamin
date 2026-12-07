import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, Shield, UserCheck } from 'lucide-react';
import type { PeranPengguna, UserProfile } from '../types';
import { adminUpdateUserRole, listAllUsers } from '../services/firestoreService';
import { useToast } from '../contexts/ToastContext';

interface AdminUsersPageProps {
  currentUser: UserProfile;
}

export function AdminUsersPage({ currentUser }: AdminUsersPageProps) {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listAllUsers();
      setUsers(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat daftar pengguna.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => `${u.nama} ${u.email} ${u.peran}`.toLowerCase().includes(q));
  }, [users, search]);

  const handleRoleChange = async (target: UserProfile, nextRole: PeranPengguna) => {
    if (target.id === currentUser.id && nextRole !== 'admin') {
      showToast('Anda tidak dapat menurunkan peran akun Anda sendiri yang sedang aktif.', 'error');
      return;
    }
    setUpdatingId(target.id);
    try {
      await adminUpdateUserRole(target.id, nextRole);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, peran: nextRole } : u)));
      showToast(
        `Peran ${target.nama} diubah menjadi ${nextRole === 'admin' ? 'Admin' : 'Peminjam'}.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah peran pengguna.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau email pengguna..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <button
          type="button"
          onClick={() => void loadUsers()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      {loading ? (
        <div className="h-64 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
      ) : (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5">Pengguna</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Peran Saat Ini</th>
                  <th className="py-3.5 px-5 text-right">Ubah Peran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        {user.photoURL ? (
                          <img
                            src={user.photoURL}
                            alt={user.nama}
                            referrerPolicy="no-referrer"
                            className="h-8 w-8 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                            {user.nama.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {user.nama}
                          {user.id === currentUser.id ? ' (Anda)' : ''}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">{user.email}</td>
                    <td className="py-3.5 px-4">
                      {user.peran === 'admin' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:border-teal-800/60 dark:bg-teal-950/60 dark:text-teal-300">
                          <Shield className="h-3.5 w-3.5" />
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <UserCheck className="h-3.5 w-3.5" />
                          Peminjam
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <select
                        disabled={updatingId === user.id || user.id === currentUser.id}
                        value={user.peran}
                        onChange={(e) => void handleRoleChange(user, e.target.value as PeranPengguna)}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 disabled:opacity-50"
                      >
                        <option value="peminjam">Peminjam</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-sm text-slate-500">
                      Tidak ada data pengguna ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

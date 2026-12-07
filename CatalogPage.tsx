import { useMemo, useState } from 'react';
import { MapPin, PackageOpen, Plus, Search, Sparkles } from 'lucide-react';
import type { AsetItem, KategoriAset, StatusAset, UserProfile } from '../types';
import { AssetVisual } from './AssetVisual';
import { StatusAsetBadge } from './StatusBadge';

interface CatalogPageProps {
  assets: AsetItem[];
  loading: boolean;
  userProfile: UserProfile;
  onBorrowAsset: (asset: AsetItem) => void;
  onSeedSampleAssets?: () => Promise<void>;
}

export function CatalogPage({
  assets,
  loading,
  userProfile,
  onBorrowAsset,
  onSeedSampleAssets,
}: CatalogPageProps) {
  const [search, setSearch] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState<'semua' | KategoriAset>('semua');
  const [statusFilter, setStatusFilter] = useState<'semua' | StatusAset>('semua');
  const [seeding, setSeeding] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((item) => {
      if (kategoriFilter !== 'semua' && item.kategori !== kategoriFilter) return false;
      if (statusFilter !== 'semua' && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.nama} ${item.lokasi} ${item.deskripsi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assets, search, kategoriFilter, statusFilter]);

  const handleSeed = async () => {
    if (!onSeedSampleAssets) return;
    setSeeding(true);
    try {
      await onSeedSampleAssets();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar Pencarian & Filter */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari proyektor, kamera, ruang rapat, atau lokasi..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            {(['semua', 'alat', 'ruangan'] as const).map((kat) => (
              <button
                key={kat}
                type="button"
                onClick={() => setKategoriFilter(kat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  kategoriFilter === kat
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {kat === 'semua' ? 'Semua Kategori' : kat === 'alat' ? 'Alat' : 'Ruangan'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            {(['semua', 'tersedia', 'perawatan'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {st === 'semua' ? 'Semua Status' : st === 'tersedia' ? 'Tersedia' : 'Perawatan'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden animate-pulse"
            >
              <div className="h-44 bg-slate-200 dark:bg-slate-800" />
              <div className="p-5 space-y-3">
                <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800/70" />
                <div className="h-10 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70 mt-4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filtered.length === 0 && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400">
            <PackageOpen className="h-7 w-7" />
          </div>
          <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
            {assets.length === 0 ? 'Katalog aset masih kosong' : 'Aset tidak ditemukan'}
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {assets.length === 0
              ? 'Belum ada data alat atau ruangan kampus yang tersimpan di database.'
              : 'Coba ubah kata kunci pencarian atau pilih filter kategori dan status lain.'}
          </p>

          {assets.length === 0 && userProfile.peran === 'admin' && onSeedSampleAssets && (
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>{seeding ? 'Memuat contoh aset...' : 'Muat 9 Data Contoh Aset'}</span>
            </button>
          )}
        </div>
      )}

      {/* Asset Grid */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((asset) => {
            const isAvailable = asset.status === 'tersedia';
            return (
              <article
                key={asset.id}
                className="group flex flex-col rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <AssetVisual
                  nama={asset.nama}
                  kategori={asset.kategori}
                  urlGambar={asset.urlGambar}
                  className="h-44 w-full shrink-0"
                />

                <div className="flex-1 p-5 flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {asset.nama}
                    </h3>
                    <StatusAsetBadge status={asset.status} />
                  </div>

                  {/* Metadata unboxed bersih tanpa pill berlapis */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-medium text-teal-700 dark:text-teal-400">
                      {asset.kategori === 'alat' ? 'Alat' : 'Ruangan'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {asset.kategori === 'alat'
                        ? `${asset.jumlah} unit tersedia`
                        : `Kapasitas ${asset.kapasitas} orang`}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {asset.deskripsi}
                  </p>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 mt-auto">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{asset.lokasi}</span>
                    </div>

                    <button
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => onBorrowAsset(asset)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{isAvailable ? 'Ajukan Pinjam' : 'Perawatan'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

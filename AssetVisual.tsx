import { useEffect, useState } from 'react';
import { Building2, Camera, Laptop, Mic, Monitor, Projector, Wrench } from 'lucide-react';
import type { KategoriAset } from '../types';

interface AssetVisualProps {
  nama: string;
  kategori: KategoriAset;
  urlGambar?: string;
  className?: string;
}

function getFallbackIcon(nama: string, kategori: KategoriAset) {
  const lower = nama.toLowerCase();
  if (lower.includes('proyektor')) return Projector;
  if (lower.includes('kamera') || lower.includes('gimbal') || lower.includes('tripod')) return Camera;
  if (lower.includes('laptop')) return Laptop;
  if (lower.includes('audio') || lower.includes('mikrofon')) return Mic;
  if (lower.includes('lab')) return Monitor;
  if (kategori === 'ruangan') return Building2;
  return Wrench;
}

export function AssetVisual({ nama, kategori, urlGambar, className = '' }: AssetVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = getFallbackIcon(nama, kategori);

  useEffect(() => {
    setImgFailed(false);
  }, [urlGambar]);

  if (urlGambar && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${className}`}>
        <img
          src={urlGambar}
          alt={nama}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden ${
        kategori === 'ruangan'
          ? 'bg-gradient-to-br from-teal-50 via-slate-100 to-teal-100/70 dark:from-teal-950/60 dark:via-slate-900 dark:to-slate-800'
          : 'bg-gradient-to-br from-slate-100 via-teal-50/50 to-orange-50/70 dark:from-slate-800 dark:via-slate-900 dark:to-teal-950/40'
      } ${className}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/80 bg-white/80 text-teal-700 shadow-sm dark:border-slate-700 dark:bg-slate-800/90 dark:text-teal-300">
        <Icon className="h-7 w-7" />
      </div>
      <span className="mt-2.5 max-w-[85%] truncate text-xs font-medium text-slate-500 dark:text-slate-400">
        {kategori === 'ruangan' ? 'Fasilitas Ruangan' : 'Inventaris Alat'}
      </span>
    </div>
  );
}

import type { KategoriAset, StatusAset } from '../types';

export interface SampleAssetSeed {
  id: string;
  nama: string;
  kategori: KategoriAset;
  deskripsi: string;
  jumlah: number;
  kapasitas: number;
  lokasi: string;
  status: StatusAset;
  urlGambar?: string;
}

export const SAMPLE_ASSETS: SampleAssetSeed[] = [
  {
    id: 'proyektor-epson-4k-01',
    nama: 'Proyektor 4K Multimedia',
    kategori: 'alat',
    deskripsi: 'Proyektor laser resolusi 4K dengan konektivitas HDMI, USB-C, dan kabel presentasi lengkap untuk kuliah atau seminar.',
    jumlah: 4,
    kapasitas: 0,
    lokasi: 'Gudang Sarana Gedung A Lt. 1',
    status: 'tersedia',
    urlGambar: '/src/assets/images/asset_projector_4k_1796667019981.jpg',
  },
  {
    id: 'kamera-mirrorless-cinema-02',
    nama: 'Kamera Mirrorless Cinema 4K',
    kategori: 'alat',
    deskripsi: 'Paket kamera produksi video dengan lensa prime 35mm, baterai cadangan ganda, dan tas pelindung untuk dokumentasi kegiatan.',
    jumlah: 3,
    kapasitas: 0,
    lokasi: 'Studio Multimedia Gedung B Lt. 2',
    status: 'tersedia',
    urlGambar: '/src/assets/images/asset_camera_mirrorless_1796667019420.jpg',
  },
  {
    id: 'laptop-workstation-03',
    nama: 'Laptop Workstation Pro 16"',
    kategori: 'alat',
    deskripsi: 'Laptop performa tinggi RAM 32GB untuk komputasi desain, simulasi, pemrograman, dan presentasi sidang.',
    jumlah: 6,
    kapasitas: 0,
    lokasi: 'Pusat Layanan TI Gedung C Lt. 1',
    status: 'tersedia',
    urlGambar: '/src/assets/images/asset_laptop_workstation_1796667019275.jpg',
  },
  {
    id: 'ruang-rapat-senat-04',
    nama: 'Ruang Rapat Cendekia',
    kategori: 'ruangan',
    deskripsi: 'Ruang rapat kaca kedap suara dilengkapi layar pintar 65 inci, papan tulis, dan sistem konferensi video.',
    jumlah: 1,
    kapasitas: 16,
    lokasi: 'Gedung Rektorat Lt. 3',
    status: 'tersedia',
    urlGambar: '/src/assets/images/asset_meeting_room_1796667019724.jpg',
  },
  {
    id: 'lab-komputer-terpadu-05',
    nama: 'Lab Komputer Terpadu 01',
    kategori: 'ruangan',
    deskripsi: 'Laboratorium komputer dengan 36 unit PC dual-monitor, jaringan Gigabit LAN, serta proyektor utama pengajar.',
    jumlah: 1,
    kapasitas: 36,
    lokasi: 'Gedung Teknik Informatika Lt. 2',
    status: 'tersedia',
    urlGambar: '/src/assets/images/asset_computer_lab_1796667020247.jpg',
  },
  {
    id: 'aula-utama-nusantara-06',
    nama: 'Aula Utama Nusantara',
    kategori: 'ruangan',
    deskripsi: 'Aula serbaguna ber-AC untuk seminar nasional, wisuda fakultas, kuliah umum, dan pameran inovasi mahasiswa.',
    jumlah: 1,
    kapasitas: 250,
    lokasi: 'Gedung Auditorium Pusat Lt. 1',
    status: 'tersedia',
  },
  {
    id: 'ruang-rapat-kolaborasi-07',
    nama: 'Ruang Diskusi Riset B-204',
    kategori: 'ruangan',
    deskripsi: 'Ruang diskusi dosen dan mahasiswa tingkat akhir dengan meja modular dan proyektor nirkabel.',
    jumlah: 1,
    kapasitas: 12,
    lokasi: 'Gedung Riset & Inovasi Lt. 2',
    status: 'tersedia',
  },
  {
    id: 'paket-audio-wireless-08',
    nama: 'Paket Audio & Mikrofon Nirkabel',
    kategori: 'alat',
    deskripsi: 'Set 2 mikrofon genggam UHF, receiver portabel, dan mixer 4-channel untuk acara diskusi dan lokakarya.',
    jumlah: 5,
    kapasitas: 0,
    lokasi: 'Gudang Sarana Gedung A Lt. 1',
    status: 'tersedia',
  },
  {
    id: 'tripod-gimbal-stabilizer-09',
    nama: 'Gimbal Stabilizer & Tripod Berat',
    kategori: 'alat',
    deskripsi: 'Unit stabilizer 3-axis untuk kamera DSLR/mirrorless beserta tripod aluminium tinggi 170 cm.',
    jumlah: 2,
    kapasitas: 0,
    lokasi: 'Studio Multimedia Gedung B Lt. 2',
    status: 'perawatan',
  },
];

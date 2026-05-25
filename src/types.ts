export interface MapelAlokasi {
  mapelName: string;
  alokasiJam: number;
}

export interface Teacher {
  id: string;
  nama: string;
  mapel: MapelAlokasi[];
}

export interface Rombel {
  id: string;
  nama: string;
  tingkat: "10" | "11" | "12";
}

export interface Laboratorium {
  id: string;
  nama: string;
  kapasitas: number; // Jumlah ruangan yang tesedia
}

export interface ConstraintSettings {
  hariSekolah: string[]; // misal: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"]
  jamPerHari: number; // misal: 8 (jam pelajaran sehari)
  maxJamBerturutTurut: number; // soft constraint slider: maksimal jam mengajar berturut-turut
  durasiPerHari?: Record<string, number>; // durasi (menit) per hari, misal: { "Senin": 45, "Selasa": 30 }
  jamMulai?: string; // Jam mulai pelajaran ke-1, misal "07:00"
}

export interface KelasGabungan {
  id: string;
  rombelIds: string[]; // rombel yang digabung, misal ["rombel-1", "rombel-2"]
  guruId: string;
  mapelName: string;
  labId: string | null; // Jika dilaksanakan di laboratorium
}

export interface JadwalSlot {
  id: string;
  hari: string;
  jamKe: number; // 1-indexed (e.g. jam ke-1 sampai jam ke-8)
  rombelId: string;
  rombelNama: string;
  guruId: string;
  guruNama: string;
  mapelName: string;
  labId: string | null;
  labNama: string | null;
  isCombined: boolean;
  combinedRombelIds?: string[]; // Jika merupakan bagian dari kelas gabungan
}

export interface SolverLog {
  timestamp: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
}

export interface DatabaseState {
  teachers: Teacher[];
  rombels: Rombel[];
  laboratories: Laboratorium[];
  settings: ConstraintSettings;
  kelasGabungan: KelasGabungan[];
  schedules: JadwalSlot[];
}

export interface KopSuratConfig {
  pemerintah: string;
  dinas: string;
  sekolah: string;
  alamat: string;
  mengetahui: string;
  jabatanKiri: string;
  namaKiri: string;
  nipKiri: string;
  tempatTanggal: string;
  jabatanKanan: string;
  namaKanan: string;
  nipKanan: string;
}

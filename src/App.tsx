import React, { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import { motion, AnimatePresence } from "motion/react";
import {
  Teacher,
  Rombel,
  Laboratorium,
  ConstraintSettings,
  KelasGabungan,
  JadwalSlot,
  DatabaseState,
  SolverLog,
  KopSuratConfig
} from "./types";
import { runAutomaticScheduler } from "./utils/solver";
import { getPeriodTimeRange } from "./utils/timeUtils";
import MasterGuru from "./components/MasterGuru";
import MasterRombel from "./components/MasterRombel";
import MasterLaboratorium from "./components/MasterLaboratorium";
import PengaturanKendala from "./components/PengaturanKendala";
import CetakJadwal from "./components/CetakJadwal";
import PrintPreviewModal from "./components/PrintPreviewModal";

import {
  Calendar,
  Users,
  Building,
  Sliders,
  Play,
  Download,
  Upload,
  Laptop,
  Printer,
  RefreshCw,
  Cpu,
  BadgeAlert,
  Server,
  CloudLightning,
  Sparkles,
  Terminal,
  Search,
  BookOpen,
  MapPin
} from "lucide-react";

export default function App() {
  // Global Database states
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [rombels, setRombels] = useState<Rombel[]>([]);
  const [laboratories, setLaboratories] = useState<Laboratorium[]>([]);
  const [settings, setSettings] = useState<ConstraintSettings>({
    hariSekolah: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"],
    jamPerHari: 8,
    maxJamBerturutTurut: 3,
  });
  const [kelasGabungan, setKelasGabungan] = useState<KelasGabungan[]>([]);
  const [schedules, setSchedules] = useState<JadwalSlot[]>([]);

  // PWA & Offline Desktop Install States
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState<boolean>(false);
  const [isInstalledApp, setIsInstalledApp] = useState<boolean>(false);

  useEffect(() => {
    // Check if running as a standalone installed desktop PWA
    if (window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone) {
      setIsInstalledApp(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('PWA installation accepted by user');
      setIsInstallable(false);
    }
    setDeferredPrompt(null);
  };

  // Persistent Kop Surat & Signatures Settings
  const [kopSurat, setKopSurat] = useState<KopSuratConfig>(() => {
    const saved = localStorage.getItem("kop_surat_config");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (_) {}
    }
    return {
      pemerintah: "PEMERINTAH PROVINSI KEPULAUAN RIAU",
      dinas: "DINAS PENDIDIKAN DAN KEBUDAYAAN",
      sekolah: "SMK NEGERI 1 BINTAN TIMUR",
      alamat: "Jalan Budi Utomo No. 5, Kijang Kota, Bintan Timur - Telp: (0771) 461234 | Pos: 29151",
      mengetahui: "Mengetahui,",
      jabatanKiri: "Kepala SMK Negeri 1 Bintan Timur",
      namaKiri: "Dr. H. Sulaiman, M.Pd.",
      nipKiri: "NIP. 19740523 200212 1 002",
      tempatTanggal: "Jakarta, 25 Mei 2026",
      jabatanKanan: "Waka Bidang Kurikulum",
      namaKanan: "Ir. H. Syarifudin, M.T.",
      nipKanan: "NIP. 19811012 201003 1 018",
    };
  });

  useEffect(() => {
    localStorage.setItem("kop_surat_config", JSON.stringify(kopSurat));
  }, [kopSurat]);

  // UI Management States
  const [activeTab, setActiveTab] = useState<"guru" | "rombel" | "lab" | "kendala" | "solver">("solver");
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<"connected" | "syncing" | "error">("connected");
  const [lastSyncedTime, setLastSyncedTime] = useState<string>("");

  // Solver Engine logging
  const [solverLogs, setSolverLogs] = useState<SolverLog[]>([]);
  const [solverSuccess, setSolverSuccess] = useState<boolean | null>(null);

  // Filter Schedule Display
  const [scheduleViewMode, setScheduleViewMode] = useState<"rombel" | "guru">("rombel");
  const [selectedRombelIdFilter, setSelectedRombelIdFilter] = useState<string>("");
  const [selectedGuruIdFilter, setSelectedGuruIdFilter] = useState<string>("");

  // Cetak State
  const [cetakMode, setCetakMode] = useState<"rombel" | "guru">("rombel");
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState<boolean>(false);

  // Load Database dari Express Server SQLite memory
  useEffect(() => {
    fetchData();
  }, []);

  const loadDataIntoState = (data: DatabaseState) => {
    setTeachers(data.teachers || []);
    setRombels(data.rombels || []);
    setLaboratories(data.laboratories || []);
    setSettings(data.settings || {
      hariSekolah: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"],
      jamPerHari: 8,
      maxJamBerturutTurut: 3,
    });
    setKelasGabungan(data.kelasGabungan || []);
    setSchedules(data.schedules || []);
    
    if (data.rombels && data.rombels.length > 0) {
      setSelectedRombelIdFilter(data.rombels[0].id);
    }
    if (data.teachers && data.teachers.length > 0) {
      setSelectedGuruIdFilter(data.teachers[0].id);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/data");
      if (!response.ok) throw new Error("Gagal memuat data dari server.");
      const data: DatabaseState = await response.json();
      
      // Save snapshot to local storage as offline database
      localStorage.setItem("project_z_local_db", JSON.stringify(data));
      loadDataIntoState(data);
      
      setSyncStatus("connected");
      setLastSyncedTime(new Date().toLocaleTimeString("id-ID"));
    } catch (error) {
      console.warn("Koneksi server terganggu. Menggunakan basis data offline lokal (localStorage)...", error);
      const savedLocal = localStorage.getItem("project_z_local_db");
      if (savedLocal) {
        try {
          const localData: DatabaseState = JSON.parse(savedLocal);
          loadDataIntoState(localData);
          setSyncStatus("offline");
          setLastSyncedTime(new Date().toLocaleTimeString("id-ID") + " (Mode Offline)");
        } catch (_) {
          setSyncStatus("error");
        }
      } else {
        setSyncStatus("offline");
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper sinkronisasi state ke backend Express (SQLite-relational emulator)
  const syncWithBackend = async (stateToSave: Partial<DatabaseState>) => {
    setSyncing(true);
    setSyncStatus("syncing");
    
    const payload = {
      teachers: stateToSave.teachers !== undefined ? stateToSave.teachers : teachers,
      rombels: stateToSave.rombels !== undefined ? stateToSave.rombels : rombels,
      laboratories: stateToSave.laboratories !== undefined ? stateToSave.laboratories : laboratories,
      settings: stateToSave.settings !== undefined ? stateToSave.settings : settings,
      kelasGabungan: stateToSave.kelasGabungan !== undefined ? stateToSave.kelasGabungan : kelasGabungan,
      schedules: stateToSave.schedules !== undefined ? stateToSave.schedules : schedules
    };

    // Always keep local storage updated instantly for real offline desktop operation
    localStorage.setItem("project_z_local_db", JSON.stringify(payload));

    try {
      const response = await fetch("/api/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error("Koneksi gagal");
      setSyncStatus("connected");
      setLastSyncedTime(new Date().toLocaleTimeString("id-ID"));
    } catch (error) {
      console.warn("Database tersimpan di penyimpanan offline browser Anda. Server tidak terjangkau.", error);
      setSyncStatus("offline");
      setLastSyncedTime(new Date().toLocaleTimeString("id-ID") + " (Mode Offline)");
    } finally {
      setSyncing(false);
    }
  };

  // Ekspor Database Schedulers ke file JSON loka
  const handleExportDatabase = () => {
    const dataToExport = {
      teachers,
      rombels,
      laboratories,
      settings,
      kelasGabungan,
      schedules
    };
    
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(dataToExport, null, 2)
    )}`;
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", jsonString);
    downloadAnchor.setAttribute("download", `Project_Z_Jadwal_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Impor Database Schedulers dari file JSON lokal
  const handleImportDatabase = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = event.target.files?.[0];
    if (!file) return;

    fileReader.onload = async (e) => {
      try {
        const importedData = JSON.parse(e.target?.result as string);
        
        if (!importedData.teachers || !importedData.rombels || !importedData.settings) {
          alert("Format berkas cadangan salah. Pastikan format berkas buatan Project Z.");
          return;
        }

        if (confirm("Apakah Anda yakin ingin mengimpor database ini? Mengimpor akan menggantikan seluruh jadwal, guru, rombel, dan kendala saat ini.")) {
          setLoading(true);
          
          loadDataIntoState(importedData);
          
          // Save locally
          localStorage.setItem("project_z_local_db", JSON.stringify(importedData));
          
          // Try sync with cloud
          try {
            await fetch("/api/save", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(importedData),
            });
            setSyncStatus("connected");
            setLastSyncedTime(new Date().toLocaleTimeString("id-ID"));
          } catch (_) {
            setSyncStatus("offline");
            setLastSyncedTime(new Date().toLocaleTimeString("id-ID") + " (Mode Offline)");
          }

          alert("Berhasil mengimpor basis data Project Z!");
        }
      } catch (err) {
        alert("Gagal membaca atau mengurai berkas JSON cadangan.");
      } finally {
        setLoading(false);
        event.target.value = "";
      }
    };
    fileReader.readAsText(file);
  };

  // Reset database ke default
  const handleResetDatabase = async () => {
    if (confirm("Apakah Anda yakin ingin mereset basis data? Semua jadwal, guru, dan kelas buatan Anda akan diganti ke data simulasi resmi.")) {
      setLoading(true);
      try {
        const response = await fetch("/api/reset", {
          method: "POST",
        });
        if (!response.ok) throw new Error("Gagal melakukan reset");
        const resData = await response.json();
        
        loadDataIntoState(resData.data);
        setSchedules([]);
        setSolverSuccess(null);
        setSolverLogs([]);
        
        localStorage.setItem("project_z_local_db", JSON.stringify(resData.data));
        alert("Database berhasil direset ke setelan awal Indonesia.");
        setSyncStatus("connected");
        setLastSyncedTime(new Date().toLocaleTimeString("id-ID"));
      } catch (error) {
        console.warn("Gagal reset via server, mereset local storage ke default...");
        const defaultState = {
          teachers: [],
          rombels: [],
          laboratories: [],
          settings: {
            hariSekolah: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"],
            jamPerHari: 8,
            maxJamBerturutTurut: 3,
          },
          kelasGabungan: [],
          schedules: []
        };
        loadDataIntoState(defaultState);
        setSchedules([]);
        setSolverSuccess(null);
        setSolverLogs([]);
        localStorage.setItem("project_z_local_db", JSON.stringify(defaultState));
        setSyncStatus("offline");
        setLastSyncedTime(new Date().toLocaleTimeString("id-ID") + " (Mode Offline)");
        alert("Database lokal direset ke kosong.");
      } finally {
        setLoading(false);
      }
    }
  };

  // CRUD Wrapper state updates with backend syncs
  const handleUpdateTeachers = (updated: Teacher[]) => {
    setTeachers(updated);
    syncWithBackend({ teachers: updated });
    // Set default filter if needed
    if (updated.length > 0 && !updated.some(t => t.id === selectedGuruIdFilter)) {
      setSelectedGuruIdFilter(updated[0].id);
    }
  };

  const handleUpdateRombels = (updated: Rombel[]) => {
    setRombels(updated);
    syncWithBackend({ rombels: updated });
    if (updated.length > 0 && !updated.some(r => r.id === selectedRombelIdFilter)) {
      setSelectedRombelIdFilter(updated[0].id);
    }
  };

  const handleUpdateLaboratories = (updated: Laboratorium[]) => {
    setLaboratories(updated);
    syncWithBackend({ laboratories: updated });
  };

  const handleUpdateSettings = (updated: ConstraintSettings) => {
    setSettings(updated);
    syncWithBackend({ settings: updated });
  };

  const handleUpdateKelasGabungan = (updated: KelasGabungan[]) => {
    setKelasGabungan(updated);
    syncWithBackend({ kelasGabungan: updated });
  };

  // PEMANGGIL SOLVER ENGINE
  const handleGenerateSchedule = () => {
    if (teachers.length === 0 || rombels.length === 0) {
      alert("Harap lengkapi Master Data Guru dan Rombel terlebih dahulu!");
      return;
    }

    setSolverLogs([
      {
        timestamp: new Date().toLocaleTimeString("id-ID"),
        message: "Melakukan pra-validasi data masukan...",
        type: "info",
      },
    ]);

    // Eksekusi CP-SAT Solver dalam TypeScript
    const result = runAutomaticScheduler(
      teachers,
      rombels,
      laboratories,
      settings,
      kelasGabungan
    );

    setSchedules(result.schedules);
    setSolverSuccess(result.success);
    setSolverLogs(result.logs);

    // Simpan hasil ke backend Express SQLite
    syncWithBackend({ schedules: result.schedules });
  };

  // EKSPOR KE EXCEL (.xlsx) MATRIX
  const handleExportExcel = () => {
    if (schedules.length === 0) {
      alert("Belum ada jadwal yang tersusun! Silakan klik 'Generate Jadwal' terlebih dahulu.");
      return;
    }

    try {
      const wb = XLSX.utils.book_new();

      // Sheet 1: Flat List (Database)
      const flatData = schedules.map((slot) => ({
        Hari: slot.hari,
        "Jam Ke": slot.jamKe,
        Rombel: slot.rombelNama,
        "Mata Pelajaran": slot.mapelName,
        "Nama Guru": slot.guruNama,
        "Lokasi / Lab": slot.labNama || "Lokal Kelas Biasa",
        "Kelas Gabungan": slot.isCombined ? "Ya" : "Tidak",
      }));
      const wsFlat = XLSX.utils.json_to_sheet(flatData);
      XLSX.utils.book_append_sheet(wb, wsFlat, "Ringkasan_Jadwal_Flat");

      // Sheet-Sheet Individual per Rombel dalam format Matrix (Hari di baris, Jam di kolom)
      rombels.forEach((romb) => {
        const rows: any[] = [];
        settings.hariSekolah.forEach((hari) => {
          const rowObj: any = { Hari: hari };
          
          // Loop tiap jam pelajaran
          for (let p = 1; p <= settings.jamPerHari; p++) {
            const slot = schedules.find(
              (s) => s.rombelId === romb.id && s.hari === hari && s.jamKe === p
            );
            rowObj[`Jam Ke-${p}`] = slot
              ? `${slot.mapelName} (${slot.guruNama.split(",")[0]}${
                  slot.labNama ? ` @ ${slot.labNama.substring(0, 8)}` : ""
                })`
              : "-";
          }
          rows.push(rowObj);
        });

        const wsRombelMatrix = XLSX.utils.json_to_sheet(rows);
        XLSX.utils.book_append_sheet(
          wb,
          wsRombelMatrix,
          `Kelas_${romb.nama.replace(/[^a-zA-Z0-9]/g, "_")}`
        );
      });

      XLSX.writeFile(wb, "Sistem_Jadwal_Sekolah_Otomatis.xlsx");
    } catch (error) {
      console.error(error);
      alert("Gagal mengekspor file Excel.");
    }
  };

  // CETAK PDF TRIGGER
  const handlePrintPDF = (mode: "rombel" | "guru") => {
    if (schedules.length === 0) {
      alert("Belum ada jadwal yang dibuat! Pastikan untuk klik 'Generate Jadwal' terlebih dahulu.");
      return;
    }
    setCetakMode(mode);
    setIsPrintPreviewOpen(true);
  };

  // Pencarian jadwal slot di UI Matriks peninjau
  const getSlot = (hari: string, jamKe: number) => {
    if (scheduleViewMode === "rombel") {
      return schedules.find(
        (s) => s.rombelId === selectedRombelIdFilter && s.hari === hari && s.jamKe === jamKe
      );
    } else {
      return schedules.find(
        (s) => s.guruId === selectedGuruIdFilter && s.hari === hari && s.jamKe === jamKe
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col font-sans p-4 gap-4">
      
      {/* SEKSI PRINT INDIVIDUAL PDF (Hidden di Layar, Tampil Hanya Ketika Cetak Kertas/Ekspor PDF) */}
      <CetakJadwal
        rombels={rombels}
        teachers={teachers}
        schedules={schedules}
        settings={settings}
        cetakMode={cetakMode}
        kopSurat={kopSurat}
      />

      {/* MODAL PRATINJAU CETAK INTERAKTIF (Untuk On-Screen dan memandu cetak) */}
      <PrintPreviewModal
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        rombels={rombels}
        teachers={teachers}
        schedules={schedules}
        settings={settings}
        initialMode={cetakMode}
        kopSurat={kopSurat}
        onUpdateKopSurat={setKopSurat}
      />

      {/* HEADER UTAMA & STATUS KONEKSI DATABASE (Hidden di Print) */}
      <header className="max-w-7xl mx-auto w-full print:hidden">
        <div className="bg-white border border-slate-200/80 rounded-2xl py-4.5 px-6 shadow-sm flex flex-col lg:flex-row justify-between items-center gap-4">
          
          {/* Logo & Judul */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl overflow-hidden shadow-md border border-slate-200 bg-white flex items-center justify-center shrink-0">
              <img 
                src="/src/assets/images/project_z_logo_1779690092528.png" 
                alt="Project Z Logo" 
                className="w-full h-full object-cover" 
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-800 tracking-tight leading-none flex items-center gap-2">
                PROJECT Z <span className="font-normal text-slate-400">| Penjadwalan Otomatis</span>
              </h1>
              <p className="text-slate-400 text-xs mt-1 italic font-medium">
                Offline-First SQLite Database Memory Stack
              </p>
            </div>
          </div>

          {/* Sistem Manajemen Berkas & Desktop PWA */}
          <div className="flex flex-wrap items-center gap-3 justify-end w-full lg:w-auto">
            
            {/* Install Desktop App (Jika bisa diinstal) */}
            {isInstallable && (
              <button
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer animate-pulse"
              >
                <Laptop className="w-3.5 h-3.5" />
                Dapatkan Aplikasi Desktop (Offline)
              </button>
            )}

            {isInstalledApp && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-[10px] font-bold">
                🖥️ Mode Desktop Standalone
              </span>
            )}

            {/* Tombol Ekspor & Impor Database Cadangan */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/60 rounded-xl p-1 shrink-0">
              <button
                onClick={handleExportDatabase}
                title="Cadangkan Seluruh Basis Data ke Berkas .json"
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-200 hover:border-indigo-200 hover:text-indigo-600 rounded-lg text-[10px] font-bold text-slate-600 cursor-pointer shadow-sm transition-all"
              >
                <Download className="w-3 h-3 text-slate-400" />
                Cadangkan (.json)
              </button>

              <label
                htmlFor="import-db-upload"
                title="Pulihkan Basis Data dari Berkas Cadangan .json"
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-200 hover:border-emerald-200 hover:text-emerald-600 rounded-lg text-[10px] font-bold text-slate-600 cursor-pointer shadow-sm transition-all"
              >
                <Upload className="w-3 h-3 text-slate-400" />
                Pulihkan
              </label>
              <input
                type="file"
                id="import-db-upload"
                accept=".json"
                onChange={handleImportDatabase}
                className="hidden"
              />
            </div>

            {/* Status Database Server SQLite */}
            <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-1.5 border border-slate-200/50 shrink-0">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  syncStatus === "connected" ? "bg-emerald-400" : syncStatus === "syncing" ? "bg-amber-400" : syncStatus === "offline" ? "bg-indigo-300" : "bg-rose-400"
                }`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${
                  syncStatus === "connected" ? "bg-emerald-500" : syncStatus === "syncing" ? "bg-amber-500" : syncStatus === "offline" ? "bg-indigo-600" : "bg-rose-500"
                }`}></span>
              </span>
              <div className="text-[11px]">
                <div className="flex items-center gap-1 font-bold text-slate-700">
                  <Server className="w-3 h-3 text-slate-400" />
                  {syncStatus === "connected" ? "Database: Cloud Sync" : syncStatus === "syncing" ? "SQLite: Menyimpan..." : syncStatus === "offline" ? "Penyimpanan: Offline Komputer" : "Koneksi Bermasalah"}
                </div>
                <p className="text-[10px] text-slate-400 font-medium">
                  {syncStatus === "offline" ? "Tersimpan Lokal & Aman" : `Status: ${lastSyncedTime || "Belum terekam"}`}
                </p>
              </div>
              <button
                onClick={fetchData}
                title="Pindai Ulang & Hubungkan Server"
                className="p-1 bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 rounded-lg text-xs cursor-pointer hover:bg-slate-50 font-semibold transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleResetDatabase}
                title="Reset Database ke Default Simulasi"
                className="p-1 px-1.5 bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-200 rounded-lg text-[10px] cursor-pointer font-bold shrink-0 transition-all"
              >
                Reset DB
              </button>
            </div>

          </div>

        </div>
      </header>

      {/* DASHBOARD SUMMARY BOX (Hidden di Print) */}
      <section className="print:hidden max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          
          {/* Header Description / Title Bento Card */}
          <div className="bento-card p-5 md:col-span-2 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold tracking-wider uppercase text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-full">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Indonesia School Solver Active
              </span>
              <h2 className="text-lg font-bold mt-3 text-slate-800 tracking-tight">Kondisi Alokasi Jadwal Kerja Pendidik</h2>
              <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                Pantau jumlah guru, rombel kelas, dan ruangan laboratorium aktif sebelum merancang sistem jadwal sekolah.
              </p>
            </div>
          </div>

          {/* Stats Bento Grid Items */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 md:col-span-2">
            <div className="bento-card p-4 flex flex-col justify-between border-l-4 border-l-indigo-600">
              <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">Total Guru</span>
              <h3 className="text-2xl font-black mt-1 text-slate-800">{teachers.length} <span className="text-xs text-slate-400 font-medium">org</span></h3>
            </div>
            <div className="bento-card p-4 flex flex-col justify-between border-l-4 border-l-emerald-600">
              <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">Rombel Aktif</span>
              <h3 className="text-2xl font-black mt-1 text-slate-800">{rombels.length} <span className="text-xs text-slate-400 font-medium">kelas</span></h3>
            </div>
            <div className="bento-card p-4 flex flex-col justify-between border-l-4 border-l-amber-600">
              <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">Laboratorium</span>
              <h3 className="text-2xl font-black mt-1 text-slate-800">{laboratories.length} <span className="text-xs text-slate-400 font-medium">unit</span></h3>
            </div>
            <div className="bento-card p-4 flex flex-col justify-between border-l-4 border-l-purple-600">
              <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">Terjadwal</span>
              <h3 className="text-2xl font-black mt-1 text-emerald-600">{schedules.length} <span className="text-xs text-slate-400 font-medium">slot</span></h3>
            </div>
          </div>

        </div>
      </section>

      {/* CONTAINER BODY UTAMA (Hidden di Print) */}
      <main className="flex-1 w-full max-w-7xl mx-auto flex flex-col md:flex-row gap-4 print:hidden overflow-hidden">
        
        {/* SIDEBAR NAVIGATION (Hidden di Print) */}
        <aside className="md:w-64 shrink-0 print:hidden">
          <div className="bento-card p-3 flex flex-row md:flex-col gap-1.5 overflow-x-auto md:overflow-visible py-3">
            <button
              onClick={() => setActiveTab("solver")}
              className={`w-full text-left p-3 rounded-lg text-sm font-semibold flex items-center gap-3 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "solver"
                  ? "bg-indigo-600 text-white shadow-sm font-bold"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-100/70"
              }`}
            >
              <Cpu className="w-4 h-4 shrink-0" /> Solver & Hasil Jadwal
            </button>
            
            <button
              onClick={() => setActiveTab("guru")}
              className={`w-full text-left p-3 rounded-lg text-sm font-semibold flex items-center gap-3 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "guru"
                  ? "bg-indigo-600 text-white shadow-sm font-bold"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-100/70"
              }`}
            >
              <Users className="w-4 h-4 shrink-0" /> Master Data Guru
            </button>

            <button
              onClick={() => setActiveTab("rombel")}
              className={`w-full text-left p-3 rounded-lg text-sm font-semibold flex items-center gap-3 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "rombel"
                  ? "bg-indigo-600 text-white shadow-sm font-bold"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-100/70"
              }`}
            >
              <Building className="w-4 h-4 shrink-0" /> Master Rombel
            </button>

            <button
              onClick={() => setActiveTab("lab")}
              className={`w-full text-left p-3 rounded-lg text-sm font-semibold flex items-center gap-3 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "lab"
                  ? "bg-indigo-600 text-white shadow-sm font-bold"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-100/70"
              }`}
            >
              <Building className="w-4 h-4 shrink-0" /> Master Laboratorium
            </button>

            <button
              onClick={() => setActiveTab("kendala")}
              className={`w-full text-left p-3 rounded-lg text-sm font-semibold flex items-center gap-3 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "kendala"
                  ? "bg-indigo-600 text-white shadow-sm font-bold"
                  : "text-slate-600 hover:text-slate-800 hover:bg-slate-100/70"
              }`}
            >
              <Sliders className="w-4 h-4 shrink-0" /> Pengaturan & Kendala
            </button>
          </div>
        </aside>

        {/* CONTAINER KONTEN AKTIF */}
        <div className="flex-1 overflow-y-auto pr-0 md:pr-1 pb-12">
          {loading ? (
            <div className="h-96 flex flex-col justify-center items-center gap-3">
              <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin" />
              <p className="text-slate-500 text-sm font-semibold">Mengambil basis data SQLite permanen...</p>
            </div>
          ) : (
            <>
              {/* TAB 1: MASTER DATA GURU */}
              {activeTab === "guru" && (
                <MasterGuru
                  teachers={teachers}
                  rombels={rombels}
                  laboratories={laboratories}
                  onUpdate={handleUpdateTeachers}
                />
              )}

              {/* TAB 2: MASTER ROMBEL */}
              {activeTab === "rombel" && (
                <MasterRombel
                  rombels={rombels}
                  onUpdate={handleUpdateRombels}
                />
              )}

              {/* TAB 3: MASTER LABORATORIUM */}
              {activeTab === "lab" && (
                <MasterLaboratorium
                  laboratories={laboratories}
                  onUpdate={handleUpdateLaboratories}
                />
              )}

              {/* TAB 4: PENGATURAN & KENDALA */}
              {activeTab === "kendala" && (
                <PengaturanKendala
                  settings={settings}
                  rombels={rombels}
                  teachers={teachers}
                  laboratories={laboratories}
                  kelasGabungan={kelasGabungan}
                  onUpdateSettings={handleUpdateSettings}
                  onUpdateKelasGabungan={handleUpdateKelasGabungan}
                />
              )}

              {/* TAB 5: SOLVER ENGINE & HASIL JADWAL */}
              {activeTab === "solver" && (
                <div className="space-y-6" id="dashboard-solver-tab">
                  
                  {/* PANEL SOLVER UTAMA */}
                  <div className="bento-card p-6" id="main-scheduler-panel">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                      <div>
                        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                          <span className="p-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm">⚡</span>
                          Google OR-Tools CP-SAT Heuristic Solver
                        </h2>
                        <p className="text-slate-500 text-sm mt-0.5">
                          Tekan tombol di samping untuk menyusun jadwal sekolah Anda secara otomatis menggunakan analisis batasan.
                        </p>
                      </div>

                      {/* Tombol Generate Acak */}
                      <button
                        onClick={handleGenerateSchedule}
                        className="w-full md:w-auto px-5 py-3.5 bg-gradient-to-r from-indigo-600 to-indigo-700 font-bold text-sm text-white rounded-xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-indigo-100 hover:from-indigo-700 hover:to-indigo-800 transition-colors"
                      >
                        <Play className="w-4 h-4 fill-white" /> Generate Jadwal Otomatis
                      </button>
                    </div>

                    {/* BLOK CONSOLE LOGGER (PENTING UNTUK FEEDBACK VISUAL) */}
                    {solverLogs.length > 0 && (
                      <div className="bg-slate-900 rounded-2xl p-4.5 mb-6 border border-slate-800" id="terminal-box">
                        <div className="flex items-center gap-2 text-slate-400 text-xs font-bold border-b border-slate-800 pb-2 mb-3">
                          <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Console Log Mesin CP-SAT Solver</span>
                        </div>
                        <div className="space-y-1.5 font-mono text-[11px] max-h-40 overflow-y-auto pr-1">
                          {solverLogs.map((log, idx) => (
                            <div key={idx} className="flex gap-2">
                              <span className="text-slate-500 shrink-0 select-none">[{log.timestamp}]</span>
                              <span className={
                                log.type === "success" ? "text-emerald-400 font-semibold" :
                                log.type === "warning" ? "text-amber-400 font-semibold" :
                                log.type === "error" ? "text-rose-400 font-black" :
                                "text-slate-300"
                              }>
                                {log.message}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* PILIHAN EKSPOR JADWAL */}
                    {schedules.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-4 border-t border-slate-50" id="export-options">
                        <button
                          onClick={handleExportExcel}
                          className="px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Download className="w-4 h-4" /> Download MS Excel (.xlsx)
                        </button>
                        <button
                          onClick={() => handlePrintPDF("rombel")}
                          className="px-4 py-2 bg-indigo-50 text-indigo-700 border border-indigo-100 hover:bg-indigo-100 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Printer className="w-4 h-4" /> Cetak & Pratinjau Resmi (Per Rombel)
                        </button>
                        <button
                          onClick={() => handlePrintPDF("guru")}
                          className="px-4 py-2 bg-purple-50 text-purple-700 border border-purple-100 hover:bg-purple-100 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Printer className="w-4 h-4" /> Cetak & Pratinjau Resmi (Per Guru)
                        </button>
                      </div>
                    )}
                  </div>

                  {/* FORM PENINJAU JADWAL PELAJARAN (MATRIKS) */}
                  {schedules.length > 0 && (
                    <div className="bento-card p-6" id="timetable-preview-matrix">
                      
                      {/* Sub header & Filter */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-5 border-b border-slate-50">
                        <div>
                          <h3 className="font-bold text-slate-800 text-lg">Matriks Peninjau Jadwal Pelajaran</h3>
                          <p className="text-slate-400 text-xs">Peninjauan langsung matriks (Hari pada Baris, Jam pada Kolom).</p>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                          {/* Segmented control Rombel vs Guru */}
                          <div className="bg-slate-100 p-1 rounded-xl flex">
                            <button
                              onClick={() => setScheduleViewMode("rombel")}
                              className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-all ${
                                scheduleViewMode === "rombel"
                                  ? "bg-white text-indigo-600 shadow-sm"
                                  : "text-slate-600 hover:text-slate-800"
                              }`}
                            >
                              Per Kelas
                            </button>
                            <button
                              onClick={() => setScheduleViewMode("guru")}
                              className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-all ${
                                scheduleViewMode === "guru"
                                  ? "bg-white text-indigo-600 shadow-sm"
                                  : "text-slate-600 hover:text-slate-800"
                              }`}
                            >
                              Per Guru
                            </button>
                          </div>

                          {/* Dropdown pemilih */}
                          {scheduleViewMode === "rombel" ? (
                            <select
                              className="bg-white border border-slate-200 rounded-xl text-xs px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 w-full sm:w-44"
                              value={selectedRombelIdFilter}
                              onChange={(e) => setSelectedRombelIdFilter(e.target.value)}
                            >
                              {rombels.map((r) => (
                                <option key={r.id} value={r.id}>
                                  Kelas {r.nama}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <select
                              className="bg-white border border-slate-200 rounded-xl text-xs px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 w-full sm:w-44"
                              value={selectedGuruIdFilter}
                              onChange={(e) => setSelectedGuruIdFilter(e.target.value)}
                            >
                              {teachers.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.nama}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>

                      {/* MATRIKS WIDGET REAL-DASHBOARD (HARI DI BARIS, JAM DI KOLOM) */}
                      <div className="overflow-hidden">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={`${scheduleViewMode}-${scheduleViewMode === "rombel" ? selectedRombelIdFilter : selectedGuruIdFilter}`}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            transition={{ duration: 0.18, ease: "easeInOut" }}
                            className="overflow-x-auto"
                          >
                            <table className="w-full text-center border-collapse border border-slate-100 min-w-[800px]">
                              <thead>
                                <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-bold text-xs uppercase tracking-wider">
                                  <th className="py-4 px-3 w-28 border-r border-slate-100 bg-slate-50">HARI</th>
                                  {Array.from({ length: settings.jamPerHari }, (_, idx) => idx + 1).map((jam) => (
                                    <th key={jam} className="py-4 px-2 border-r border-slate-100">
                                      JamKe-{jam}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {settings.hariSekolah.map((hari) => (
                                  <tr key={hari} className="border-b border-slate-100 hover:bg-slate-50/20 transition-all">
                                    
                                    {/* Nama Hari */}
                                    <td className="py-5 px-3 font-bold text-slate-700 bg-slate-50/40 border-r border-slate-100 uppercase text-xs">
                                      {hari}
                                    </td>

                                    {/* Loop jam pelajaran */}
                                    {Array.from({ length: settings.jamPerHari }, (_, idx) => idx + 1).map((jam) => {
                                      const slot = getSlot(hari, jam);
                                      return (
                                        <td key={jam} className="p-2 border-r border-slate-100 h-28 align-top text-left w-36">
                                          {slot ? (
                                            <div className="h-full bg-slate-100/55 hover:bg-indigo-50/50 hover:border-indigo-200 border border-slate-200/50 rounded-xl p-2.5 flex flex-col justify-between transition-all">
                                              <div>
                                                <div className="font-bold text-slate-800 text-[11px] leading-snug line-clamp-2">
                                                  {slot.mapelName}
                                                </div>
                                                <div className="text-[9px] text-slate-400 font-semibold truncate mt-1">
                                                  {scheduleViewMode === "rombel" ? (
                                                    <span className="flex items-center gap-0.5">
                                                      👤 {slot.guruNama.split(",")[0]}
                                                    </span>
                                                  ) : (
                                                    <span className="flex items-center gap-0.5">
                                                      🏫 Kelas: {slot.rombelNama}
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                              
                                              {/* Lab Indicator Badge & combined status */}
                                              <div className="flex flex-wrap gap-1 mt-2.5 text-[8px] font-black uppercase items-center">
                                                <span className="inline-flex items-center gap-0.5 px-1 py-0.5 bg-slate-200/60 text-slate-700 rounded text-[8.5px] font-bold">
                                                  ⏱️ {getPeriodTimeRange(jam, hari, settings)}
                                                </span>
                                                {slot.labNama && (
                                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-100">
                                                    <MapPin className="w-2 h-2" /> {slot.labNama.substring(0, 11)}
                                                  </span>
                                                )}
                                                {slot.isCombined && (
                                                  <span className="inline-flex px-1.5 py-0.5 bg-indigo-100/70 text-indigo-800 rounded border border-indigo-200 font-bold">
                                                    Gabungan
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="h-full border border-dashed border-slate-100 rounded-xl flex flex-col items-center justify-center text-center p-2 text-slate-400 select-none">
                                              <span className="italic text-[10px] text-slate-300">Kosong</span>
                                              <span className="text-[8px] mt-1 font-bold text-slate-400 opacity-80">{getPeriodTimeRange(jam, hari, settings)}</span>
                                            </div>
                                          )}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </motion.div>
                        </AnimatePresence>
                      </div>

                    </div>
                  )}

                  {/* JIKA JADWAL MASIH KOSONG */}
                  {schedules.length === 0 && (
                    <div className="bento-card border-dashed p-12 text-center" id="no-schedule-box">
                      <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Calendar className="w-6 h-6" />
                      </div>
                      <h3 className="font-bold text-slate-800 text-lg">Belum Ada Jadwal Pelajaran</h3>
                      <p className="text-slate-400 text-sm max-w-md mx-auto mt-1 leading-relaxed">
                        Database Anda saat ini kosong dari alokasi penanggalan kurikulum. Tekan tombol <strong>Generate Jadwal Pelajaran</strong> untuk menyusun jadwal secara kilat.
                      </p>
                    </div>
                  )}

                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* FOOTER COPYRIGHT */}
      <footer className="max-w-7xl mx-auto w-full text-center py-6 mt-4 border-t border-slate-200/60 print:hidden">
        <p className="text-xs font-bold text-slate-400 tracking-wider">
          &copy; {new Date().getFullYear()} Zulfanzari baichuni Hamzah &bull; All Rights Reserved.
        </p>
        <p className="text-[10px] text-slate-400 mt-1 font-semibold uppercase tracking-widest opacity-85">
          PROJECT Z &bull; Automated School Timetable Engine
        </p>
      </footer>

    </div>
  );
}

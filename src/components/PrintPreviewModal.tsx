import React, { useState } from "react";
import { motion } from "motion/react";
import { Rombel, Teacher, JadwalSlot, ConstraintSettings, KopSuratConfig } from "../types";
import { Printer, X, ChevronLeft, ChevronRight, Eye, Info, PenTool, LayoutGrid, FileText } from "lucide-react";
import { getPeriodTimeRange } from "../utils/timeUtils";

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  rombels: Rombel[];
  teachers: Teacher[];
  schedules: JadwalSlot[];
  settings: ConstraintSettings;
  initialMode: "rombel" | "guru";
  kopSurat: KopSuratConfig;
  onUpdateKopSurat: (newKop: KopSuratConfig) => void;
}

export default function PrintPreviewModal({
  isOpen,
  onClose,
  rombels,
  teachers,
  schedules,
  settings,
  initialMode,
  kopSurat,
  onUpdateKopSurat,
}: PrintPreviewModalProps) {
  const [viewMode, setViewMode] = useState<"rombel" | "guru">(initialMode);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isEditPanelOpen, setIsEditPanelOpen] = useState<boolean>(true);

  if (!isOpen) return null;

  const listJam = Array.from({ length: settings.jamPerHari }, (_, idx) => idx + 1);
  const listHari = settings.hariSekolah;

  const totalPages = viewMode === "rombel" ? rombels.length : teachers.length;
  const currentIndex = Math.min(activeIndex, totalPages - 1 >= 0 ? totalPages - 1 : 0);

  const activeRombel = rombels[currentIndex];
  const activeTeacher = teachers[currentIndex];

  // Pagging handlers
  const handleNext = () => {
    if (currentIndex < totalPages - 1) {
      setActiveIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setActiveIndex(currentIndex - 1);
    }
  };

  // Mendapatkan slot jadwal berdasarkan rombel, hari, dan jam
  const getSlotRombel = (rombelId: string, hari: string, jamKe: number) => {
    return schedules.find(
      (s) => s.rombelId === rombelId && s.hari === hari && s.jamKe === jamKe
    );
  };

  // Mendapatkan slot jadwal berdasarkan guru, hari, dan jam
  const getSlotGuru = (guruId: string, hari: string, jamKe: number) => {
    return schedules.find(
      (s) => s.guruId === guruId && s.hari === hari && s.jamKe === jamKe
    );
  };

  const handleInputChange = (field: keyof KopSuratConfig, value: string) => {
    onUpdateKopSurat({
      ...kopSurat,
      [field]: value,
    });
  };

  // Unduh dokumen cetakan .html mandiri
  const downloadStandaloneHtml = () => {
    const isRombel = viewMode === "rombel";
    const headerTitle = isRombel ? "Jadwal Jabaran Pelajaran Kelas (Rombel)" : "Jadwal Mengajar Guru (Individual)";
    
    let docBody = "";
    const targets = isRombel ? rombels : teachers;
    
    targets.forEach((target, index) => {
      const isLast = index === targets.length - 1;
      const titleLabel = isRombel 
        ? `KELAS: ${target.nama.toUpperCase()} (TINGKAT ${target.tingkat})` 
        : `GURU / PENDIDIK: ${target.nama.toUpperCase()}`;
        
      const detailLabel = isRombel
        ? "Tahun Ajaran 2026/2027 - Agenda Akademik Resmi Sekolah"
        : `Mata Pelajaran Diampu: ${target.mapel.map((m: any) => `${m.mapelName} (${m.alokasiJam} Jam)`).join(", ")}`;

      // Generate table rows
      let rowsHtml = "";
      listHari.forEach(hari => {
        let cellsHtml = "";
        listJam.forEach(jam => {
          const slot = isRombel 
            ? getSlotRombel(target.id, hari, jam)
            : getSlotGuru(target.id, hari, jam);
            
          if (slot) {
            cellsHtml += `
              <td style="border: 2px solid black; padding: 6px; text-align: center; height: 75px; vertical-align: middle; width: 11.1%; background-color: #fafafa;">
                <div style="display: flex; flex-direction: column; justify-content: space-between; height: 100%; box-sizing: border-box;">
                  <div style="font-weight: 800; font-size: 10px; text-transform: uppercase; line-height: 1.2; color: #000000;">
                    ${slot.mapelName}
                  </div>
                  <div style="font-size: 9px; color: #1e293b; font-weight: bold; margin-top: 4px;">
                    ${isRombel ? slot.guruNama.split(",")[0] : 'Kelas: ' + slot.rombelNama}
                  </div>
                  <div style="font-size: 7.5px; color: #475569; font-weight: bold; margin-top: 3px; font-family: monospace;">
                    ⏱️ ${getPeriodTimeRange(jam, hari, settings)}
                  </div>
                  ${slot.labNama ? `
                    <div style="font-size: 7px; color: #1e1b4b; font-weight: 800; text-transform: uppercase; margin-top: 3px; padding: 1px 3px; background: #e0e7ff; border: 1px solid #c7d2fe; border-radius: 2px; display: inline-block; margin-left: auto; margin-right: auto; width: max-content;">
                      📍 LAB: ${slot.labNama.substring(0, 10)}
                    </div>
                  ` : ''}
                  ${slot.isCombined ? `
                    <div style="font-size: 7px; color: #022c22; font-weight: 900; text-transform: uppercase; margin-top: 2px; padding: 1px 3px; background: #d1fae5; border: 1px solid #a7f3d0; border-radius: 2px; display: inline-block; margin-left: auto; margin-right: auto; width: max-content;">
                      GABUNGAN
                    </div>
                  ` : ''}
                </div>
              </td>
            `;
          } else {
            cellsHtml += `
              <td style="border: 2px solid black; padding: 6px; text-align: center; height: 75px; vertical-align: middle; width: 11.1%; background-color: #ffffff; box-sizing: border-box;">
                <div style="font-size: 7.5px; color: #cbd5e1; font-weight: bold; font-family: monospace; display: flex; align-items: center; justify-content: center; height: 100%;">
                  ${getPeriodTimeRange(jam, hari, settings)}
                </div>
              </td>
            `;
          }
        });

        rowsHtml += `
          <tr>
            <td style="border: 2px solid black; padding: 8px 4px; font-weight: bold; font-size: 10px; background-color: #f1f5f9; text-align: center; text-transform: uppercase; width: 80px; color: #000000;">
              ${hari}
            </td>
            ${cellsHtml}
          </tr>
        `;
      });

      // Generate the A4 sheet page
      docBody += `
        <div class="sheet" style="${!isLast ? 'page-break-after: always;' : ''} margin: 20px auto; max-width: 21cm; padding: 1.5cm; background: white; box-sizing: border-box; border: 1px solid #cbd5e1; border-radius: 4px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
          <!-- KOP SURAT FORMAL -->
          <div style="text-align: center; margin-bottom: 24px; border-bottom: 3px solid black; padding-bottom: 8px; position: relative;">
            <h4 style="font-size: 10px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; margin: 0; line-height: 1.2;">${kopSurat.pemerintah}</h4>
            <h3 style="font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; margin: 2px 0 0 0; line-height: 1.2;">${kopSurat.dinas}</h3>
            <h2 style="font-size: 14px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; margin: 4px 0 0 0; line-height: 1.3;">${kopSurat.sekolah}</h2>
            <p style="font-size: 8px; color: #4b5563; font-style: italic; margin: 4px 0 0 0; font-weight: 500;">
              ${kopSurat.alamat}
            </p>
          </div>

          <!-- RECIPIENT TITLE -->
          <div style="text-align: center; margin-top: 24px; margin-bottom: 20px;">
            <h1 style="font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; text-decoration: underline; margin: 0; color: #000000;">
              ${headerTitle.toUpperCase()}
            </h1>
            <p style="font-size: 10px; font-weight: bold; margin-top: 5px; margin-bottom: 0; color: #000000;">
              ${titleLabel}
            </p>
            <p style="font-size: 8px; color: #4b5563; font-style: italic; margin-top: 3px; font-weight: 500;">
              ${detailLabel}
            </p>
          </div>

          <!-- TABLE -->
          <table style="width: 100%; border-collapse: collapse; border: 2px solid black; font-size: 9px; margin: 12px 0 24px 0; background-color: white;">
            <thead>
              <tr style="background-color: #f1f5f9; border-bottom: 2px solid black;">
                <th style="border: 2px solid black; padding: 10px 4px; font-weight: 800; text-transform: uppercase; width: 80px; letter-spacing: 0.5px; color: #000000;">HARI</th>
                ${listJam.map(j => `<th style="border: 2px solid black; padding: 10px 4px; font-weight: 800; color: #000000;">JAM ${j}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <!-- SIGNATURE -->
          <div style="margin-top: 40px; display: flex; justify-content: space-between; font-size: 9px; color: black; line-height: 1.4;">
            <div style="text-align: left;">
              <p style="margin: 0; font-weight: 500;">${kopSurat.mengetahui}</p>
              <p style="margin: 2px 0 0 0; font-weight: bold;">${kopSurat.jabatanKiri}</p>
              <div style="height: 55px;"></div>
              <p style="margin: 0; font-weight: bold; text-decoration: underline;">${kopSurat.namaKiri}</p>
              <p style="margin: 0; font-size: 8px; color: #4b5563;">${kopSurat.nipKiri}</p>
            </div>
            <div style="text-align: right;">
              <p style="margin: 0; font-weight: 500;">${kopSurat.tempatTanggal}</p>
              <p style="margin: 2px 0 0 0; font-weight: bold;">${kopSurat.jabatanKanan}</p>
              <div style="height: 55px;"></div>
              <p style="margin: 0; font-weight: bold; text-decoration: underline;">${kopSurat.namaKanan}</p>
              <p style="margin: 0; font-size: 8px; color: #4b5563;">${kopSurat.nipKanan}</p>
            </div>
          </div>
        </div>
      `;
    });

    const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Cetak Resmi - ${kopSurat.sekolah}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;900&display=swap');
    body {
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      margin: 0;
      padding: 20px 0;
      background-color: #cbd5e1;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    @media print {
      body {
        background-color: white !important;
        padding: 0 !important;
      }
      .sheet {
        box-shadow: none !important;
        border: none !important;
        padding: 0 !important;
        margin: 0 !important;
        width: 100% !important;
        height: auto !important;
      }
    }
  </style>
</head>
<body>
  ${docBody}
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 500);
    };
  </script>
</body>
</html>`;

    // Trigger download
    const blob = new Blob([fullHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Cetak_Jadwal_${kopSurat.sekolah.replace(/\s+/g, "_")}_${viewMode === 'rombel' ? 'Rombel' : 'Guru'}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-hidden print:hidden" id="print-preview-overlay">
      <div className="bg-[#FAFBFD] rounded-3xl w-full max-w-7xl shadow-2xl border border-slate-200/80 flex flex-col h-[92vh] md:h-[88vh]">
        
        {/* HEADER MODAL */}
        <div className="bg-white border-b border-slate-200 p-4 px-6 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800 text-sm md:text-base">Pratinjau & Atur Kop Cetak Formal</h3>
              <p className="text-slate-400 text-[10px] md:text-xs">Kustomisasi data identitas surat keputusan secara real-time</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Toggle Mode Rombel/Guru */}
            <div className="bg-slate-100 p-1 rounded-xl flex gap-1 text-[11px] font-bold">
              <button
                onClick={() => {
                  setViewMode("rombel");
                  setActiveIndex(0);
                }}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "rombel"
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Matriks Kelas
              </button>
              <button
                onClick={() => {
                  setViewMode("guru");
                  setActiveIndex(0);
                }}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "guru"
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Pribadi Guru
              </button>
            </div>

            {/* Toggle Panel Edit */}
            <button
              onClick={() => setIsEditPanelOpen(!isEditPanelOpen)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                isEditPanelOpen
                  ? "bg-indigo-50 border-indigo-200 text-indigo-600"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <PenTool className="w-4 h-4" /> Edit Identitas {isEditPanelOpen ? "(Sembunyi)" : "(Tampilkan)"}
            </button>

            {/* COMBINED ACTION BUTTON (UNDUH & CETAK PRINT AUTOMATIC) - EMERALD GRADIENT */}
            <button
              onClick={downloadStandaloneHtml}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-md shadow-emerald-100 cursor-pointer animate-pulse-subtle"
              title="Satu tombol ajaib: Unduh berkas dengan pemicu dialog cetak otomatis terlampir"
            >
              <Printer className="w-4 h-4" /> Cetak & Unduh Dokumen (.html)
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* CONTAINER TIPS */}
        <div className="bg-amber-50 border-b border-amber-100/70 px-6 py-2.5 text-[11px] text-amber-950 flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-extrabold text-amber-900">Solusi Sukses Cetak dalam Sandboxed Browser:</span> Kami telah menyatukan aksi cetak! Cukup klik tombol hijau <strong className="text-emerald-800">"Cetak & Unduh Dokumen (.html)"</strong> di atas. Setelah file terunduh, silakan klik ganda (double-click) file tersebut langsung dari komputer Anda. File tersebut akan terbuka di browser Anda dan dialog cetak kertas/PDF fisik akan langsung tampil secara otomatis dengan data kustomisasi Anda!
          </div>
        </div>

        {/* BODY CONTAINER (SPLIT: LEFT COMPONENT CONFIG - RIGHT PAPER DISPLAY) */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row bg-slate-50">
          
          {/* LEFT: EDIT PANEL (KOP & TANDA TANGAN) */}
          {isEditPanelOpen && (
            <div className="w-full md:w-[350px] border-r border-slate-200 bg-white overflow-y-auto p-5 gap-5 flex flex-col shrink-0">
              
              <div className="border-b border-slate-100 pb-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
                  <LayoutGrid className="w-3.5 h-3.5 text-indigo-500" /> KOP SURAT SEKOLAH
                </h4>
                <p className="text-[10px] text-slate-400 mt-1 leading-normal">Sesuaikan nama lembaga, dinas, sekolah, dan info alamat di bagian atas dokumen.</p>
              </div>

              <div className="flex flex-col gap-3">
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Pemerintah Provinsi / Daerah</label>
                  <input
                    type="text"
                    value={kopSurat.pemerintah}
                    onChange={(e) => handleInputChange("pemerintah", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                    placeholder="Contoh: PEMERINTAH PROVINSI REPUBLIK INDONESIA"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Dinas Pembina</label>
                  <input
                    type="text"
                    value={kopSurat.dinas}
                    onChange={(e) => handleInputChange("dinas", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800"
                    placeholder="Contoh: DINAS PENDIDIKAN DAN KEBUDAYAAN"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Nama Satuan Pendidikan (Sekolah)</label>
                  <input
                    type="text"
                    value={kopSurat.sekolah}
                    onChange={(e) => handleInputChange("sekolah", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-slate-900"
                    placeholder="Contoh: SMK NEGERI 1 BINTAN TIMUR"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Alamat Lengkap & Informasi Kontak</label>
                  <textarea
                    rows={3}
                    value={kopSurat.alamat}
                    onChange={(e) => handleInputChange("alamat", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium text-slate-800 leading-normal"
                    placeholder="Isikan alamat sekolah, no telepon, email, dan kode pos"
                  />
                </div>
              </div>

              <div className="border-b border-slate-100 pb-2 pt-2">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-indigo-500" /> TANDA TANGAN (KIRI)
                </h4>
                <p className="text-[10px] text-slate-400 mt-1">Identitas dan nama pimpinan pengesah di pojok kiri bawah.</p>
              </div>

              <div className="flex flex-col gap-3">
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Kata Pembuka</label>
                  <input
                    type="text"
                    value={kopSurat.mengetahui}
                    onChange={(e) => handleInputChange("mengetahui", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none"
                    placeholder="Contoh: Mengetahui,"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Jabatan Resmi</label>
                  <input
                    type="text"
                    value={kopSurat.jabatanKiri}
                    onChange={(e) => handleInputChange("jabatanKiri", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none"
                    placeholder="Contoh: Kepala SMK Negeri 1 Bintan Timur"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Nama Lengkap & Gelar</label>
                  <input
                    type="text"
                    value={kopSurat.namaKiri}
                    onChange={(e) => handleInputChange("namaKiri", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Nomor Identitas (NIP)</label>
                  <input
                    type="text"
                    value={kopSurat.nipKiri}
                    onChange={(e) => handleInputChange("nipKiri", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white"
                  />
                </div>
              </div>

              <div className="border-b border-slate-100 pb-2 pt-2">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-indigo-500" /> TANDA TANGAN (KANAN)
                </h4>
                <p className="text-[10px] text-slate-400 mt-1">Status tempat, tanggal, dan nama wakil pembuat kebijakan.</p>
              </div>

              <div className="flex flex-col gap-3 pb-8">
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Tempat, Tanggal Pembuatan</label>
                  <input
                    type="text"
                    value={kopSurat.tempatTanggal}
                    onChange={(e) => handleInputChange("tempatTanggal", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Jabatan Pembuat</label>
                  <input
                    type="text"
                    value={kopSurat.jabatanKanan}
                    onChange={(e) => handleInputChange("jabatanKanan", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Nama Lengkap & Gelar</label>
                  <input
                    type="text"
                    value={kopSurat.namaKanan}
                    onChange={(e) => handleInputChange("namaKanan", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Nomor Identitas (NIP)</label>
                  <input
                    type="text"
                    value={kopSurat.nipKanan}
                    onChange={(e) => handleInputChange("nipKanan", e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white"
                  />
                </div>
              </div>

            </div>
          )}

          {/* RIGHT: PAPER SIMULATOR WITH LIVE PREVIEW */}
          <div className="flex-1 flex flex-col overflow-hidden">
            
            {/* CONTROLS PAGINATION SHEET */}
            <div className="flex items-center justify-between p-3 px-6 bg-slate-100 border-b border-slate-200 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-500">Melihat Lembar:</span>
                <span className="px-2.5 py-1 bg-white border border-slate-200 text-slate-800 rounded-lg font-black uppercase">
                  {viewMode === "rombel"
                    ? `Kelas ${activeRombel?.nama || ""}`
                    : `Pribadi Guru: ${activeTeacher?.nama || ""}`}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  disabled={currentIndex === 0}
                  onClick={handlePrev}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer text-slate-600"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-medium text-slate-500 select-none">
                  Halaman <strong className="text-slate-800">{currentIndex + 1}</strong> dari <strong className="text-slate-800">{totalPages}</strong>
                </span>
                <button
                  disabled={currentIndex === totalPages - 1}
                  onClick={handleNext}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer text-slate-600"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* THE VISUAL SHEET WRAPPER */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-100/60 flex justify-center">
              
              <div className="bg-white max-w-[21cm] w-full shadow-lg border border-slate-300/80 p-[1.5cm] rounded-[4px] relative text-black" style={{ minHeight: "29.7cm" }}>
                
                {/* WATERMARK SIMULATION */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.03] pointer-events-none select-none text-center">
                  <span className="text-8xl font-black uppercase text-indigo-950 tracking-widest block">A4 PAPER</span>
                  <span className="text-sm font-semibold tracking-wider text-slate-900 mt-2 block">Cetak Jabaran Resmi</span>
                </div>

                {/* KOP SURAT FORMAL */}
                <div className="text-center mb-6 pl-2 pr-2 text-black border-b-[3px] border-black pb-2 relative">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider m-0 leading-tight">{kopSurat.pemerintah}</h4>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider m-0 mt-0.5 leading-tight">{kopSurat.dinas}</h3>
                  <h2 className="text-sm font-extrabold uppercase tracking-widest m-0 mt-1 leading-snug">{kopSurat.sekolah}</h2>
                  <p className="text-[8px] text-slate-600 italic m-0 mt-1 font-medium leading-relaxed">
                    {kopSurat.alamat}
                  </p>
                  {/* Double border effect */}
                  <div className="absolute left-0 right-0 bottom-[-5px] border-b border-black"></div>
                </div>

                {/* CONTENT DEPENDS ON MODE */}
                {viewMode === "rombel" && activeRombel && (
                  <div>
                    {/* JUDUL JADWAL */}
                    <div className="text-center mt-6 mb-5">
                      <h1 className="text-[11px] font-extrabold uppercase tracking-wider underline text-black">
                        JADWAL JABARAN PELAJARAN KELAS (ROMBEL)
                      </h1>
                      <p className="text-[10px] font-bold mt-1 text-black">
                        KELAS: {activeRombel.nama.toUpperCase()} (TINGKAT {activeRombel.tingkat})
                      </p>
                      <p className="text-[8px] text-slate-600 italic mt-0.5 font-medium">
                        Tahun Ajaran 2026/2027 - Agenda Akademik Resmi Sekolah
                      </p>
                    </div>

                    {/* MATRIKS TABEL */}
                    <table className="w-full text-center border-collapse border-2 border-black text-[9px] my-3 bg-white">
                      <thead>
                        <tr className="bg-slate-100/70 border-b-2 border-black">
                          <th className="border-2 border-black py-2 px-1 font-extrabold text-black uppercase w-16 tracking-wider">
                            HARI
                          </th>
                          {listJam.map((jam) => (
                            <th key={jam} className="border-2 border-black py-2 px-0.5 text-slate-900 font-extrabold w-20">
                              JAM {jam}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {listHari.map((hari) => (
                          <tr key={hari} className="border-b border-black">
                            <td className="border-2 border-black py-3 px-1 font-extrabold bg-slate-50 text-slate-900 uppercase">
                              {hari}
                            </td>
                            {listJam.map((jam) => {
                              const slot = getSlotRombel(activeRombel.id, hari, jam);
                              return (
                                <td key={jam} className="border-2 border-black p-1 text-center h-16 leading-tight select-none w-[11.1%]">
                                  {slot ? (
                                    <div className="flex flex-col justify-between h-full p-0.5">
                                      <div className="font-extrabold text-slate-900 text-[9px] uppercase tracking-dense leading-snug line-clamp-2">
                                        {slot.mapelName}
                                      </div>
                                      <div className="text-[7.5px] text-slate-500 font-bold mt-0.5 font-mono">
                                        ⏱️ ${getPeriodTimeRange(jam, hari, settings)}
                                      </div>
                                      <div className="text-[8px] text-zinc-700 font-bold">
                                        {slot.guruNama.split(",")[0]}
                                      </div>
                                      {slot.labNama && (
                                        <div className="text-[7px] text-indigo-900 font-extrabold uppercase mt-0.5 px-1 bg-indigo-50 border border-indigo-100 rounded-sm inline-block mx-auto">
                                          {slot.labNama.substring(0, 8)}
                                        </div>
                                      )}
                                      {slot.isCombined && (
                                        <div className="text-[7px] text-emerald-950 font-black uppercase mt-0.5 px-0.5 bg-emerald-50 border border-emerald-100 rounded-sm inline-block mx-auto border-dashed">
                                          GABUNG
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="text-center font-mono text-[7px] font-bold text-slate-300">
                                      {getPeriodTimeRange(jam, hari, settings)}
                                    </div>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {viewMode === "guru" && activeTeacher && (
                  <div>
                    {/* JUDUL JADWAL GURU */}
                    <div className="text-center mt-6 mb-5">
                      <h1 className="text-[11px] font-extrabold uppercase tracking-wider underline text-black">
                        JADWAL MENGAJAR GURU (INDIVIDUAL)
                      </h1>
                      <p className="text-[10px] font-bold mt-1 text-black uppercase">
                        GURU / PENDIDIK: {activeTeacher.nama.toUpperCase()}
                      </p>
                      <p className="text-[8px] text-slate-600 font-medium tracking-tight mt-0.5">
                        Mata Pelajaran Diampu: {activeTeacher.mapel.map(m => `${m.mapelName} (${m.alokasiJam} Jam)`).join(", ")}
                      </p>
                    </div>

                    {/* MATRIKS TABEL UNTUK GURU */}
                    <table className="w-full text-center border-collapse border-2 border-black text-[9px] my-3 bg-white">
                      <thead>
                        <tr className="bg-slate-100/70 border-b-2 border-black">
                          <th className="border-2 border-black py-2 px-1 font-extrabold text-black uppercase w-16 tracking-wider">
                            HARI
                          </th>
                          {listJam.map((jam) => (
                            <th key={jam} className="border-2 border-black py-2 px-0.5 text-slate-900 font-extrabold w-20">
                              JAM {jam}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {listHari.map((hari) => (
                          <tr key={hari} className="border-b border-black">
                            <td className="border-2 border-black py-3 px-1 font-extrabold bg-slate-50 text-slate-900 uppercase">
                              {hari}
                            </td>
                            {listJam.map((jam) => {
                              const slot = getSlotGuru(activeTeacher.id, hari, jam);
                              return (
                                <td key={jam} className="border-2 border-black p-1 text-center h-16 leading-tight select-none w-[11.1%]">
                                  {slot ? (
                                    <div className="flex flex-col justify-between h-full p-0.5">
                                      <div className="font-extrabold text-slate-900 text-[9px] uppercase tracking-dense leading-snug line-clamp-2">
                                        {slot.mapelName}
                                      </div>
                                      <div className="text-[7.5px] text-slate-500 font-bold mt-0.5 font-mono">
                                        ⏱️ ${getPeriodTimeRange(jam, hari, settings)}
                                      </div>
                                      <div className="text-[8px] text-indigo-950 font-black">
                                        🏫 {slot.rombelNama}
                                      </div>
                                      {slot.labNama && (
                                        <div className="text-[7px] text-amber-900 font-extrabold uppercase mt-0.5 px-1 bg-amber-50 border border-amber-100 rounded-sm inline-block mx-auto">
                                          RUANG: {slot.labNama.substring(0, 8)}
                                        </div>
                                      )}
                                      {slot.isCombined && (
                                        <div className="text-[7px] text-emerald-900 font-black uppercase mt-0.5 px-0.5 bg-emerald-50 border border-emerald-100 rounded-sm inline-block mx-auto">
                                          GABUNG
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="text-center font-mono text-[7px] font-bold text-slate-300">
                                      {getPeriodTimeRange(jam, hari, settings)}
                                    </div>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* SIGNATURE SECTION (CONNECTED LIVE TO CONTROLS) */}
                <div className="mt-10 flex justify-between px-4 text-black text-[8px] md:text-[9.5px] leading-relaxed">
                  <div>
                    <p className="font-medium">{kopSurat.mengetahui}</p>
                    <p className="font-bold mt-0.5">{kopSurat.jabatanKiri}</p>
                    <div className="h-12"></div>
                    <p className="font-bold underline">{kopSurat.namaKiri}</p>
                    <p className="text-slate-500 text-[7px] md:text-[8px]">{kopSurat.nipKiri}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{kopSurat.tempatTanggal}</p>
                    <p className="font-bold mt-0.5">{kopSurat.jabatanKanan}</p>
                    <div className="h-12"></div>
                    <p className="font-bold underline">{kopSurat.namaKanan}</p>
                    <p className="text-slate-500 text-[7px] md:text-[8px]">{kopSurat.nipKanan}</p>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

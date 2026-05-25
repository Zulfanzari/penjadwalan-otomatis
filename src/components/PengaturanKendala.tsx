import React, { useState } from "react";
import { ConstraintSettings, Rombel, Teacher, Laboratorium, KelasGabungan } from "../types";
import { Save, Plus, Trash2, Calendar, Settings, ShieldAlert, Users } from "lucide-react";
import { getPeriodTimeRange } from "../utils/timeUtils";

interface PengaturanKendalaProps {
  settings: ConstraintSettings;
  rombels: Rombel[];
  teachers: Teacher[];
  laboratories: Laboratorium[];
  kelasGabungan: KelasGabungan[];
  onUpdateSettings: (newSettings: ConstraintSettings) => void;
  onUpdateKelasGabungan: (newKG: KelasGabungan[]) => void;
}

const ALL_DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export default function PengaturanKendala({
  settings,
  rombels,
  teachers,
  laboratories,
  kelasGabungan,
  onUpdateSettings,
  onUpdateKelasGabungan,
}: PengaturanKendalaProps) {
  // Local state untuk Settings
  const [activeDays, setActiveDays] = useState<string[]>(settings.hariSekolah);
  const [jamPerHari, setJamPerHari] = useState<number>(settings.jamPerHari);
  const [maxJamBerturutTurut, setMaxJamBerturutTurut] = useState<number>(settings.maxJamBerturutTurut);
  
  // Local state untuk durasi jam pelajaran
  const [durasiPerHari, setDurasiPerHari] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    ALL_DAYS.forEach((day) => {
      initial[day] = settings.durasiPerHari?.[day] ?? 45; // Default 45 Menit jika belum disimpan
    });
    return initial;
  });
  
  const [jamMulai, setJamMulai] = useState<string>(settings.jamMulai || "07:00");

  // Local state untuk Kelas Gabungan Baru
  const [selectedRombels, setSelectedRombels] = useState<string[]>([]);
  const [selectedGuruId, setSelectedGuruId] = useState("");
  const [mapelName, setMapelName] = useState("");
  const [selectedLabId, setSelectedLabId] = useState<string>("");

  const handleDayToggle = (day: string) => {
    let updated: string[];
    if (activeDays.includes(day)) {
      if (activeDays.length === 1) return; // Harus ada minimal 1 hari aktif
      updated = activeDays.filter((d) => d !== day);
    } else {
      // Masukkan dan urutkan sesuai urutan ALL_DAYS
      updated = [...activeDays, day].sort((a, b) => ALL_DAYS.indexOf(a) - ALL_DAYS.indexOf(b));
    }
    setActiveDays(updated);
  };

  const handleSaveSettings = () => {
    onUpdateSettings({
      hariSekolah: activeDays,
      jamPerHari,
      maxJamBerturutTurut,
      durasiPerHari,
      jamMulai,
    });
    alert("Konfigurasi waktu dan soft constraint berhasil disimpan!");
  };

  const handleAddKelasGabungan = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRombels.length < 2) {
      alert("Pilih minimal 2 rombel untuk digabung!");
      return;
    }
    if (!selectedGuruId) {
      alert("Pilih Guru pengampu kelas gabungan!");
      return;
    }
    if (!mapelName.trim()) {
      alert("Isikan nama Mata Pelajaran untuk kelas gabungan!");
      return;
    }

    const newKG: KelasGabungan = {
      id: `kg-${Date.now()}`,
      rombelIds: selectedRombels,
      guruId: selectedGuruId,
      mapelName: mapelName.trim(),
      labId: selectedLabId || null,
    };

    onUpdateKelasGabungan([...kelasGabungan, newKG]);
    
    // Reset inputs
    setSelectedRombels([]);
    setSelectedGuruId("");
    setMapelName("");
    setSelectedLabId("");
  };

  const handleDeleteKelasGabungan = (id: string) => {
    if (confirm("Hapus pengaturan kelas gabungan ini?")) {
      onUpdateKelasGabungan(kelasGabungan.filter((k) => k.id !== id));
    }
  };

  const handleRombelCheckboxChange = (rombelId: string) => {
    if (selectedRombels.includes(rombelId)) {
      setSelectedRombels(selectedRombels.filter((id) => id !== rombelId));
    } else {
      setSelectedRombels([...selectedRombels, rombelId]);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="pengaturan-kendala-section">
      
      {/* 1. Pengaturan Waktu & Soft Constraint */}
      <div className="bento-card p-6 flex flex-col justify-between" id="time-settings-block">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-2">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm">⚙️</span>
            Pengaturan Kalender & Soft Constraint
          </h2>
          <p className="text-slate-500 text-sm mb-6">
            Atur parameter waktu sekolah dan batasan harian guru secara fleksibel.
          </p>

          {/* Hari Sekolah */}
          <div className="mb-6">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" /> Hari Sekolah Aktif
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_DAYS.slice(0, 6).map((day) => {
                const isActive = activeDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleDayToggle(day)}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                      isActive
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Jam Mulai Belajar & Durasi per Hari */}
          <div className="mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <span className="p-1 bg-indigo-50 text-indigo-600 rounded">⏱️</span> Pengaturan Jam & Durasi Sesi KBM per Hari
            </h3>
            
            <div className="mb-4">
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Jam Mulai KBM (Pelajaran ke-1)
              </label>
              <input
                type="time"
                value={jamMulai}
                onChange={(e) => setJamMulai(e.target.value || "07:00")}
                className="w-32 px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-400 ml-2 font-medium">Jam masuk pertama (e.g. 07:00).</span>
            </div>

            <div className="space-y-3">
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                Durasi 1 Jam Pelajaran Per Hari (Menit)
              </label>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1">
                {activeDays.map((day) => (
                  <div key={day} className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-col justify-between gap-1 shadow-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-extrabold text-indigo-950">{day}</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={20}
                          max={90}
                          value={durasiPerHari[day] !== undefined ? durasiPerHari[day] : 45}
                          onChange={(e) => {
                            const val = parseInt(e.target.value) || 45;
                            setDurasiPerHari({
                              ...durasiPerHari,
                              [day]: Math.max(15, Math.min(180, val)),
                            });
                          }}
                          className="w-12 px-1.5 py-0.5 text-xs text-center font-bold bg-slate-50 border border-slate-200 rounded-lg text-indigo-700"
                        />
                        <span className="text-[10px] text-slate-500 font-extrabold">Menit</span>
                      </div>
                    </div>
                    
                    {/* Live preview */}
                    <div className="text-[8px] text-slate-500 font-medium bg-slate-50 p-1 rounded mt-1 border border-slate-100 italic">
                      Jam 1: {getPeriodTimeRange(1, day, { hariSekolah: activeDays, jamPerHari, maxJamBerturutTurut, durasiPerHari, jamMulai })} | Jam 2: {getPeriodTimeRange(2, day, { hariSekolah: activeDays, jamPerHari, maxJamBerturutTurut, durasiPerHari, jamMulai })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Slider Jumlah Jam Pelajaran */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Settings className="w-3.5 h-3.5 text-indigo-600" /> Jam Pelajaran / Hari
              </label>
              <span className="text-sm font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                {jamPerHari} Sesi/Hari
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={12}
              className="w-full accent-indigo-600 h-2 bg-slate-100 rounded-lg cursor-pointer"
              value={jamPerHari}
              onChange={(e) => setJamPerHari(parseInt(e.target.value))}
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-medium px-1 mt-1">
              <span>4 Jam (Setengah Hari)</span>
              <span>8 Jam (Standar)</span>
              <span>12 Jam (Full Day)</span>
            </div>
          </div>

          {/* Soft Constraint Slider */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-500" /> Batas Maks Jam Mengajar Berurutan (Soft Constraint)
              </label>
              <span className="text-sm font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full">
                {maxJamBerturutTurut} Jam Maksimal
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={6}
              className="w-full accent-amber-500 h-2 bg-slate-100 rounded-lg cursor-pointer"
              value={maxJamBerturutTurut}
              onChange={(e) => setMaxJamBerturutTurut(parseInt(e.target.value))}
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-medium px-1 mt-1">
              <span>2 Jam berurutan</span>
              <span>3 Jam (Rekomendasi)</span>
              <span>6 Jam (Maksimal)</span>
            </div>
            <p className="text-slate-400 text-[11px] mt-1.5 leading-relaxed">
              * Heuristik solver akan mementingkan agar guru tidak mengajar berturut-turut melebihi batas ini dalam satu hari untuk mencegah kelelahan.
            </p>
          </div>
        </div>

        <div>
          <button
            onClick={handleSaveSettings}
            className="w-full mt-4 font-semibold text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-4 py-3 flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-indigo-100 transition-colors"
          >
            <Save className="w-4 h-4" /> Simpan Konfigurasi Waktu
          </button>
        </div>
      </div>

      {/* 2. Fitur Kelas Gabungan */}
      <div className="bento-card p-6" id="kelas-gabungan-block">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-2">
          <span className="p-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm">👥</span>
          Fitur Kelas Gabungan (Combined Classes)
        </h2>
        <p className="text-slate-500 text-sm mb-6">
          Gabungkan rombel yang diajar oleh guru yang sama di ruangan/lab yang sama pada jam yang sama (misal Penjaskes, Informatika, atau Seni).
        </p>

        {/* Form Kelas Gabungan */}
        <form onSubmit={handleAddKelasGabungan} className="p-4 bg-slate-50 rounded-xl mb-6">
          <div className="mb-4">
            <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Pilih Rombel / Kelas yang Digabung (Min. 2)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 overflow-y-auto max-h-32 p-1">
              {rombels.map((r) => (
                <label
                  key={r.id}
                  className={`flex items-center gap-2 p-2 border rounded-lg text-xs font-semibold cursor-pointer select-none transition-colors ${
                    selectedRombels.includes(r.id)
                      ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50/50"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="accent-indigo-600 w-3.5 h-3.5"
                    checked={selectedRombels.includes(r.id)}
                    onChange={() => handleRombelCheckboxChange(r.id)}
                  />
                  {r.nama}
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Guru Pengampu</label>
              <select
                className="w-full text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
                value={selectedGuruId}
                onChange={(e) => setSelectedGuruId(e.target.value)}
              >
                <option value="">-- Pilih Guru --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nama}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Mata Pelajaran</label>
              <input
                type="text"
                placeholder="Misal: Informatika, Olahraga"
                className="w-full text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-800 focus:outline-none focus:border-indigo-500 placeholder-slate-400"
                value={mapelName}
                onChange={(e) => setMapelName(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Lokasi Laboratorium (Opsional)</label>
              <select
                className="w-full text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
                value={selectedLabId}
                onChange={(e) => setSelectedLabId(e.target.value)}
              >
                <option value="">Tidak Menggunakan Lab (Kelas Biasa)</option>
                {laboratories.map((lab) => (
                  <option key={lab.id} value={lab.id}>
                    {lab.nama}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2.5 flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Gabungkan Kelas
              </button>
            </div>
          </div>
        </form>

        {/* Daftar Kelas Gabungan */}
        <div className="overflow-x-auto max-h-56">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500 font-semibold bg-slate-50/50">
                <th className="py-2.5 px-3">Gabungan Kelas</th>
                <th className="py-2.5 px-3">Guru & Mapel</th>
                <th className="py-2.5 px-3">Lab</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {kelasGabungan.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400 font-medium">
                    Belum ada kelas gabungan yang diatur.
                  </td>
                </tr>
              ) : (
                kelasGabungan.map((kg) => {
                  const teacher = teachers.find((t) => t.id === kg.guruId);
                  const lab = laboratories.find((l) => l.id === kg.labId);
                  const clsNames = kg.rombelIds
                    .map((id) => rombels.find((r) => r.id === id)?.nama || id)
                    .join(" ⚡ ");

                  return (
                    <tr key={kg.id} className="hover:bg-slate-50/30 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-slate-700">
                        <div className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span>{clsNames}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        <div className="font-semibold">{kg.mapelName}</div>
                        <div className="text-[10px] text-slate-400 italic truncate max-w-[150px]">
                          {teacher ? teacher.nama : "Guru Tidak Dikenal"}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        {lab ? (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-medium text-[10px]">
                            {lab.nama}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic text-[10px]">Kelas Biasa</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => handleDeleteKelasGabungan(kg.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                          title="Batalkan Gabungan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

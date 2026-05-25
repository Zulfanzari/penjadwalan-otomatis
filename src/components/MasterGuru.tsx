import React, { useState } from "react";
import { Teacher, Rombel, Laboratorium, MapelAlokasi } from "../types";
import { Plus, Trash2, Edit3, Check, X, BookOpen, MapPin, CheckSquare, GraduationCap } from "lucide-react";

interface MasterGuruProps {
  teachers: Teacher[];
  rombels: Rombel[];
  laboratories: Laboratorium[];
  onUpdate: (updatedTeachers: Teacher[]) => void;
}

export default function MasterGuru({
  teachers,
  rombels,
  laboratories,
  onUpdate,
}: MasterGuruProps) {
  // State untuk form Guru Baru
  const [namaGuru, setNamaGuru] = useState("");
  const [currentMapelList, setCurrentMapelList] = useState<any[]>([]);

  // State untuk menginput satu Mapel Baru ke Guru Baru yang sedang dibuat
  const [mapelInput, setMapelInput] = useState("");
  const [jamInput, setJamInput] = useState<number>(3);
  const [labInputDetail, setLabInputDetail] = useState("");
  const [selectedRombelIdsDetail, setSelectedRombelIdsDetail] = useState<string[]>([]);

  // State untuk Edit Guru
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNama, setEditNama] = useState("");
  const [editMapelList, setEditMapelList] = useState<any[]>([]);
  
  // State untuk menginput Mapel ketika sedang EDIT Guru
  const [editMapelInput, setEditMapelInput] = useState("");
  const [editJamInput, setEditJamInput] = useState<number>(3);
  const [editLabInput, setEditLabInput] = useState("");
  const [editSelectedRombelIds, setEditSelectedRombelIds] = useState<string[]>([]);

  // Toggle pilihan rombel di form guru baru
  const toggleRombelNewGuru = (id: string) => {
    if (selectedRombelIdsDetail.includes(id)) {
      setSelectedRombelIdsDetail(selectedRombelIdsDetail.filter((rid) => rid !== id));
    } else {
      setSelectedRombelIdsDetail([...selectedRombelIdsDetail, id]);
    }
  };

  // Toggle pilihan rombel di form edit guru
  const toggleRombelEditGuru = (id: string) => {
    if (editSelectedRombelIds.includes(id)) {
      setEditSelectedRombelIds(editSelectedRombelIds.filter((rid) => rid !== id));
    } else {
      setEditSelectedRombelIds([...editSelectedRombelIds, id]);
    }
  };

  // Tambah mata pelajaran ke list guru baru
  const addMapelToNewList = () => {
    if (!mapelInput.trim()) {
      alert("Masukkan nama Mata Pelajaran!");
      return;
    }
    if (selectedRombelIdsDetail.length === 0) {
      alert("Pilih minimal satu kelas (Rombel) tujuan!");
      return;
    }

    const newMapel = {
      mapelName: mapelInput.trim(),
      alokasiJam: Math.max(1, jamInput),
      preferredLabId: labInputDetail || undefined,
      targetRombelIds: selectedRombelIdsDetail,
    };

    setCurrentMapelList([...currentMapelList, newMapel]);
    
    // Reset input mapel
    setMapelInput("");
    setJamInput(3);
    setLabInputDetail("");
    setSelectedRombelIdsDetail([]);
  };

  // Hapus mapel dari list guru baru
  const removeMapelFromNewList = (index: number) => {
    setCurrentMapelList(currentMapelList.filter((_, idx) => idx !== index));
  };

  // Simpan Guru Baru
  const handleAddNewGuru = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaGuru.trim()) {
      alert("Masukkan nama Guru!");
      return;
    }
    if (currentMapelList.length === 0) {
      alert("Tambahkan mata pelajaran terlebih dahulu untuk guru ini!");
      return;
    }

    const newTeacher: Teacher = {
      id: `guru-${Date.now()}`,
      nama: namaGuru.trim(),
      mapel: currentMapelList,
    };

    onUpdate([...teachers, newTeacher]);
    
    // Reset form
    setNamaGuru("");
    setCurrentMapelList([]);
    setMapelInput("");
    setJamInput(3);
    setLabInputDetail("");
    setSelectedRombelIdsDetail([]);
  };

  // Edit Guru
  const startEditGuru = (guru: Teacher) => {
    setEditingId(guru.id);
    setEditNama(guru.nama);
    setEditMapelList(guru.mapel.map(m => ({
      mapelName: m.mapelName,
      alokasiJam: m.alokasiJam,
      preferredLabId: (m as any).preferredLabId || "",
      targetRombelIds: (m as any).targetRombelIds || []
    })));
    
    // Reset edit inputs
    setEditMapelInput("");
    setEditJamInput(3);
    setEditLabInput("");
    setEditSelectedRombelIds([]);
  };

  // Tambah mapel ketika EDIT guru
  const addMapelToEditList = () => {
    if (!editMapelInput.trim()) {
      alert("Masukkan nama Mata Pelajaran!");
      return;
    }
    if (editSelectedRombelIds.length === 0) {
      alert("Pilih minimal satu kelas (Rombel) tujuan!");
      return;
    }

    const newMapel = {
      mapelName: editMapelInput.trim(),
      alokasiJam: Math.max(1, editJamInput),
      preferredLabId: editLabInput || undefined,
      targetRombelIds: editSelectedRombelIds,
    };

    setEditMapelList([...editMapelList, newMapel]);
    
    // Reset edit inputs mata pelajaran
    setEditMapelInput("");
    setEditJamInput(3);
    setEditLabInput("");
    setEditSelectedRombelIds([]);
  };

  // Hapus mapel ketika EDIT guru
  const removeMapelFromEditList = (index: number) => {
    setEditMapelList(editMapelList.filter((_, idx) => idx !== index));
  };

  const saveEditGuru = (id: string) => {
    if (!editNama.trim()) {
      alert("Nama Guru tidak boleh kosong");
      return;
    }
    if (editMapelList.length === 0) {
      alert("Pertahankan minimal satu mata pelajaran!");
      return;
    }

    const updated = teachers.map((t) => {
      if (t.id === id) {
        return {
          ...t,
          nama: editNama.trim(),
          mapel: editMapelList,
        };
      }
      return t;
    });

    onUpdate(updated);
    setEditingId(null);
  };

  const handleDeleteGuru = (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus data Guru ini?")) {
      onUpdate(teachers.filter((t) => t.id !== id));
    }
  };

  return (
    <div className="space-y-6" id="master-guru-section">
      
      {/* 1. Form Input Guru Baru */}
      <div className="bento-card p-6" id="form-new-guru">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-2">
          <span className="p-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm">👨‍🏫</span>
          Tambah Data Master Guru
        </h2>
        <p className="text-slate-500 text-sm mb-6">
          Input nama guru dan tentukan beberapa mata pelajaran (Multi-Mapel) beserta rombel tujuan dan target beban mengajar harian/mingguan.
        </p>

        <form onSubmit={handleAddNewGuru} className="space-y-5">
          {/* Baris Nama Guru */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5Packed">Nama Lengkap Guru (Beserta Gelar)</label>
            <input
              type="text"
              placeholder="Contoh: Drs. H. Muhaimin, M.Pd."
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white"
              value={namaGuru}
              onChange={(e) => setNamaGuru(e.target.value)}
            />
          </div>

          {/* Sub-form Pengisian Multi Mapel */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 mb-3">
              <BookOpen className="w-4 h-4 text-indigo-500" /> Pengaturan Alokasi Mata Pelajaran
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* Nama Mapapel */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Nama Mata Pelajaran</label>
                <input
                  type="text"
                  placeholder="Contoh: Matematika, Kimia"
                  className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  value={mapelInput}
                  onChange={(e) => setMapelInput(e.target.value)}
                />
              </div>

              {/* Alokasi Jam / Kebutuhan Target */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Alokasi Mengajar Seminggu (Jam)</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
                  value={jamInput}
                  onChange={(e) => setJamInput(parseInt(e.target.value) || 1)}
                />
              </div>

              {/* Lab Penggunaan */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Kebutuhan Laboratorium (Opsional)</label>
                <select
                  className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
                  value={labInputDetail}
                  onChange={(e) => setLabInputDetail(e.target.value)}
                >
                  <option value="">Tidak membutuhkan Lab (Kelas Biasa)</option>
                  {laboratories.map((lab) => (
                    <option key={lab.id} value={lab.id}>
                      {lab.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Pemilihan Rombel checkbox untuk Mapel Guru Baru */}
            <div className="mb-4">
              <span className="block text-xs font-semibold text-slate-500 mb-1.5 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-500" /> Kelas (Rombel) Diajar:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {rombels.length === 0 ? (
                  <span className="text-xs text-amber-600 bg-amber-50 px-3 py-1 rounded">
                    Tambahkan Rombel terlebih dahulu di Master Rombel agar kelas dapat dipilih!
                  </span>
                ) : (
                  rombels.map((rombel) => {
                    const isChecked = selectedRombelIdsDetail.includes(rombel.id);
                    return (
                      <button
                        type="button"
                        key={rombel.id}
                        onClick={() => toggleRombelNewGuru(rombel.id)}
                        className={`text-xs px-2.5 py-1.5 font-semibold rounded-lg border transition-all cursor-pointer ${
                          isChecked
                            ? "bg-indigo-600 text-white border-indigo-600 font-bold"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {rombel.nama}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={addMapelToNewList}
              className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" /> Tambah Mapel ke Guru
            </button>
          </div>

          {/* List of Temporarily added subjects */}
          {currentMapelList.length > 0 && (
            <div className="space-y-2">
              <span className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Daftar Mapel Terkait Guru Baru ini:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentMapelList.map((m, idx) => {
                  const labName = laboratories.find(l => l.id === m.preferredLabId)?.nama;
                  const targetNames = m.targetRombelIds.map((rid: string) => rombels.find(r => r.id === rid)?.nama || rid).join(", ");
                  return (
                    <div key={idx} className="flex justify-between items-center text-xs p-3 bg-indigo-50 text-indigo-800 rounded-lg border border-indigo-100">
                      <div>
                        <div className="font-bold flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                          {m.mapelName} ({m.alokasiJam} Jam/Minggu)
                        </div>
                        <div className="text-[10px] text-indigo-700 mt-1"> Kelas: <span className="font-bold">{targetNames}</span></div>
                        {labName && (
                          <div className="text-[10px] text-amber-700 flex items-center gap-0.5 mt-0.5">
                            <MapPin className="w-3 h-3" /> {labName}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMapelFromNewList(idx)}
                        className="p-1 hover:bg-white text-rose-600 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Submit Teacher Button */}
          <button
            type="submit"
            className="w-full text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl py-3 cursor-pointer shadow-sm shadow-indigo-100 transition-colors"
          >
            Simpan Guru & Seluruh Alokasi Mapel
          </button>
        </form>
      </div>

      {/* 2. Daftar & Edit Guru yang Terdaftar */}
      <div className="bento-card p-6" id="teachers-list">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-2">
          <span className="p-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm">📋</span>
          Database Master Guru & Beban Mengajar
        </h2>
        <p className="text-slate-500 text-sm mb-6">
          Berikut adalah daftar data guru beserta mata pelajaran yang diampu dan alokasi rombel kelas masing-masing.
        </p>

        <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
          {teachers.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-medium">
              Belum ada data Guru terdaftar. Silakan masukkan data di atas.
            </div>
          ) : (
            teachers.map((teacher) => {
              const isEditing = editingId === teacher.id;
              // Hitung total beban mengajar per minggu
              const totalBeban = teacher.mapel.reduce((sum, m) => sum + (m.alokasiJam * ((m as any).targetRombelIds?.length || 1)), 0);

              return (
                <div
                  key={teacher.id}
                  className={`border rounded-2xl p-4.5 transition-all ${
                    isEditing ? "border-indigo-500 bg-indigo-50/20 shadow-md shadow-indigo-50/55" : "border-slate-100 bg-white hover:border-slate-200"
                  }`}
                >
                  {isEditing ? (
                    // FORM EDIT GURU
                    <div className="space-y-4">
                      {/* Edit Nama */}
                      <div>
                        <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Ubah Nama Guru</label>
                        <input
                          type="text"
                          className="w-full text-sm bg-white border border-slate-200 rounded-lg h-9 px-3 text-slate-800"
                          value={editNama}
                          onChange={(e) => setEditNama(e.target.value)}
                        />
                      </div>

                      {/* Subform Mapel saat EDIT */}
                      <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-3">
                        <span className="block text-xs font-bold text-indigo-900">Ubah / Tambah Alokasi Baru:</span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            placeholder="Mata Pelajaran"
                            className="bg-white border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-800"
                            value={editMapelInput}
                            onChange={(e) => setEditMapelInput(e.target.value)}
                          />
                          <input
                            type="number"
                            min={1}
                            placeholder="Alokasi Jam"
                            className="bg-white border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-800"
                            value={editJamInput}
                            onChange={(e) => setEditJamInput(parseInt(e.target.value) || 1)}
                          />
                          <select
                            className="bg-white border border-slate-200 rounded px-1.5 py-1 text-xs text-slate-800"
                            value={editLabInput}
                            onChange={(e) => setEditLabInput(e.target.value)}
                          >
                            <option value="">Lokal Kelas</option>
                            {laboratories.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.nama}
                              </option>
                            ))}
                          </select>
                        </div>
                        {/* Rombel Selector */}
                        <div>
                          <span className="block text-[10px] font-bold text-slate-500 mb-1">Rombel Tujuan:</span>
                          <div className="flex flex-wrap gap-1">
                            {rombels.map((r) => {
                              const isChecked = editSelectedRombelIds.includes(r.id);
                              return (
                                <button
                                  type="button"
                                  key={r.id}
                                  onClick={() => toggleRombelEditGuru(r.id)}
                                  className={`text-[10px] px-2 py-1 font-semibold rounded border transition-all cursor-pointer ${
                                    isChecked
                                      ? "bg-indigo-600 text-white border-indigo-600"
                                      : "bg-white text-slate-600 border-slate-200"
                                  }`}
                                >
                                  {r.nama}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={addMapelToEditList}
                          className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600 rounded text-xs font-semibold cursor-pointer"
                        >
                          Tambah Alokasi Mapel
                        </button>
                      </div>

                      {/* Tampilkan Daftar Mapel Terdaftar untuk Guru ini */}
                      <div className="space-y-1.5">
                        <span className="block text-xs font-bold text-slate-600">Daftar Mata Pelajaran Saat Ini:</span>
                        {editMapelList.map((m, idx) => {
                          const lab = laboratories.find(l => l.id === m.preferredLabId);
                          const targetNames = m.targetRombelIds.map((rid: string) => rombels.find(r => r.id === rid)?.nama || rid).join(", ");
                          return (
                            <div key={idx} className="flex justify-between items-center bg-white p-2 border border-slate-100 rounded text-xs text-slate-700">
                              <div>
                                <span className="font-bold">{m.mapelName}</span> ({m.alokasiJam} Jam) - Kelas: <span className="font-semibold">{targetNames || "None"}</span>
                                {lab && <span className="text-amber-600 block text-[10px]">📍 {lab.nama}</span>}
                              </div>
                              <button
                                type="button"
                                onClick={() => removeMapelFromEditList(idx)}
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Tombol Simpan / Batal */}
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => saveEditGuru(teacher.id)}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold cursor-pointer flex items-center gap-1"
                        >
                          <Check className="w-4 h-4" /> Simpan Semua Perubahan
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-600 rounded text-xs font-bold cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    // VIEW MODE GURU
                    <div>
                      <div className="flex justify-between items-start mb-2.5">
                        <div>
                          <h3 className="font-bold text-slate-800 text-base">{teacher.nama}</h3>
                          <p className="text-indigo-600 text-xs font-bold mt-0.5 flex items-center gap-1">
                            <span className="p-1 px-1.5 rounded bg-indigo-50 border border-indigo-100 text-[10px]">
                              Total Beban: {totalBeban} Jam / Minggu
                            </span>
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => startEditGuru(teacher)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer transition-colors"
                            title="Edit Guru"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteGuru(teacher.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                            title="Hapus Guru"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* List Mapel guru ini */}
                      <div className="space-y-1.5 mt-3 border-t border-slate-50 pt-2.5">
                        {teacher.mapel.map((m, mIdx) => {
                          const targetIds: string[] = (m as any).targetRombelIds || [];
                          const targetNames = targetIds.map(rid => rombels.find(r => r.id === rid)?.nama || rid).join(", ");
                          const preferredLabId = (m as any).preferredLabId;
                          const labName = preferredLabId ? laboratories.find(l => l.id === preferredLabId)?.nama : null;

                          return (
                            <div key={mIdx} className="p-2.5 bg-slate-50/70 border border-slate-100 rounded-lg text-xs leading-relaxed">
                              <div className="flex justify-between font-semibold text-slate-700">
                                <span className="text-slate-800 font-bold">{m.mapelName}</span>
                                <span className="text-indigo-600 bg-indigo-50/50 px-1.5 py-0.5 rounded font-bold text-[10px] border border-indigo-100/50">
                                  {m.alokasiJam} Jam
                                </span>
                              </div>
                              <div className="text-slate-500 mt-1">
                                Rombel: <span className="font-bold text-slate-700">{targetNames || "Semua (Default Rombel)"}</span>
                              </div>
                              {labName && (
                                <div className="text-amber-700 text-[10px] font-semibold mt-0.5 flex items-center gap-0.5">
                                  📍 Ruang: {labName}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

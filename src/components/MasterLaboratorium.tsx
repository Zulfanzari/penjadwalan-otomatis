import React, { useState } from "react";
import { Laboratorium } from "../types";
import { Plus, Trash2, Edit2, Check, X } from "lucide-react";

interface MasterLaboratoriumProps {
  laboratories: Laboratorium[];
  onUpdate: (updatedLaboratories: Laboratorium[]) => void;
}

export default function MasterLaboratorium({ laboratories, onUpdate }: MasterLaboratoriumProps) {
  const [newNama, setNewNama] = useState("");
  const [newKapasitas, setNewKapasitas] = useState<number>(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNama, setEditNama] = useState("");
  const [editKapasitas, setEditKapasitas] = useState<number>(1);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNama.trim()) return;

    if (laboratories.some((l) => l.nama.toLowerCase() === newNama.trim().toLowerCase())) {
      alert("Nama Laboratorium sudah terdaftar!");
      return;
    }

    const newLab: Laboratorium = {
      id: `lab-${Date.now()}`,
      nama: newNama.trim(),
      kapasitas: Math.max(1, newKapasitas),
    };

    onUpdate([...laboratories, newLab]);
    setNewNama("");
    setNewKapasitas(1);
  };

  const handleDelete = (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus laboratorium ini?")) {
      onUpdate(laboratories.filter((l) => l.id !== id));
    }
  };

  const startEdit = (lab: Laboratorium) => {
    setEditingId(lab.id);
    setEditNama(lab.nama);
    setEditKapasitas(lab.kapasitas);
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const handleSaveEdit = (id: string) => {
    if (!editNama.trim()) return;

    if (laboratories.some((l) => l.id !== id && l.nama.toLowerCase() === editNama.trim().toLowerCase())) {
      alert("Nama Laboratorium sudah terdaftar!");
      return;
    }

    onUpdate(
      laboratories.map((l) =>
        l.id === id ? { ...l, nama: editNama.trim(), kapasitas: Math.max(1, editKapasitas) } : l
      )
    );
    setEditingId(null);
  };

  return (
    <div className="bento-card p-6" id="master-lab-card">
      <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-2">
        <span className="p-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm">🧪</span>
        Data Master Laboratorium
      </h2>
      <p className="text-slate-500 text-sm mb-6">
        Definisikan ruangan laboratorium sekolah beserta jumlah kapasitas unit yang tersedia.
      </p>

      {/* Form Input Laboratorium Baru */}
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 p-4 bg-slate-50 rounded-xl">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Laboratorium</label>
          <input
            type="text"
            className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
            placeholder="Contoh: Lab Komputer, Lab Kimia"
            value={newNama}
            onChange={(e) => setNewNama(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Jumlah Ruangan Tersedia (Unit)</label>
          <input
            type="number"
            min={1}
            className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
            value={newKapasitas}
            onChange={(e) => setNewKapasitas(parseInt(e.target.value) || 1)}
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="w-full text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2.5 flex items-center justify-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" /> Tambah Lab
          </button>
        </div>
      </form>

      {/* Tabel Laboratorium */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500 font-semibold bg-slate-50/50">
              <th className="py-3 px-4">Nama Laboratorium</th>
              <th className="py-3 px-4">Kapasitas Maksimal (Sesi Simultan)</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {laboratories.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-8 text-center text-slate-400 font-medium">
                  Belum ada data Laboratorium. Silakan tambahkan melalui form di atas.
                </td>
              </tr>
            ) : (
              laboratories.map((lab) => (
                <tr key={lab.id} className="hover:bg-slate-50/30 transition-colors">
                  <td className="py-3.5 px-4 text-slate-800">
                    {editingId === lab.id ? (
                      <input
                        type="text"
                        className="bg-white border border-slate-200 rounded px-2 py-1 text-sm text-slate-800 w-full max-w-xs font-semibold"
                        value={editNama}
                        onChange={(e) => setEditNama(e.target.value)}
                      />
                    ) : (
                      <span className="font-semibold">{lab.nama}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 font-medium">
                    {editingId === lab.id ? (
                      <input
                        type="number"
                        min={1}
                        className="bg-white border border-slate-200 rounded px-2 py-1 text-sm text-slate-800 w-24"
                        value={editKapasitas}
                        onChange={(e) => setEditKapasitas(parseInt(e.target.value) || 1)}
                      />
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold">
                        {lab.kapasitas} Ruangan aktif
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {editingId === lab.id ? (
                      <div className="flex gap-1.5 justify-end">
                        <button
                          onClick={() => handleSaveEdit(lab.id)}
                          className="p-1 px-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Simpan
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-1 px-2.5 text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-600 rounded flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Batal
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-1.5 justify-end">
                        <button
                          onClick={() => startEdit(lab)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer transition-colors"
                          title="Ubah Laboratorium"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(lab.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                          title="Hapus Laboratorium"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

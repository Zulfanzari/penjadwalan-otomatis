import React, { useState } from "react";
import { Rombel } from "../types";
import { Plus, Trash2, Edit2, Check, X, ShieldAlert } from "lucide-react";

interface MasterRombelProps {
  rombels: Rombel[];
  onUpdate: (updatedRombels: Rombel[]) => void;
}

export default function MasterRombel({ rombels, onUpdate }: MasterRombelProps) {
  const [newNama, setNewNama] = useState("");
  const [newTingkat, setNewTingkat] = useState<"10" | "11" | "12">("10");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNama, setEditNama] = useState("");
  const [editTingkat, setEditTingkat] = useState<"10" | "11" | "12">("10");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNama.trim()) return;

    // Cek duplikasi nama rombel
    if (rombels.some((r) => r.nama.toLowerCase() === newNama.trim().toLowerCase())) {
      alert("Nama Rombel sudah ada!");
      return;
    }

    const newRombel: Rombel = {
      id: `rombel-${Date.now()}`,
      nama: newNama.trim(),
      tingkat: newTingkat,
    };

    onUpdate([...rombels, newRombel]);
    setNewNama("");
  };

  const handleDelete = (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus rombel ini? Menghapus rombel juga akan membatalkan penugasan kelas gabungan terkait.")) {
      onUpdate(rombels.filter((r) => r.id !== id));
    }
  };

  const startEdit = (rombel: Rombel) => {
    setEditingId(rombel.id);
    setEditNama(rombel.nama);
    setEditTingkat(rombel.tingkat);
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const handleSaveEdit = (id: string) => {
    if (!editNama.trim()) return;
    
    // Cek duplikasi kecuali dirinya sendiri
    if (rombels.some((r) => r.id !== id && r.nama.toLowerCase() === editNama.trim().toLowerCase())) {
      alert("Nama Rombel sudah ada!");
      return;
    }

    onUpdate(
      rombels.map((r) =>
        r.id === id ? { ...r, nama: editNama.trim(), tingkat: editTingkat } : r
      )
    );
    setEditingId(null);
  };

  return (
    <div className="bento-card p-6" id="master-rombel-card">
      <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-2">
        <span className="p-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm">🏫</span>
        Data Master Rombel (Kelas)
      </h2>
      <p className="text-slate-500 text-sm mb-6">
        Kelola data kelas yang akan dijadwalkan untuk tingkat 10, 11, dan 12.
      </p>

      {/* Form Input Rombel Baru */}
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 p-4 bg-slate-50 rounded-xl">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Rombel / Kelas</label>
          <input
            type="text"
            className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
            placeholder="Contoh: 10-A, 11-MIPA 1"
            value={newNama}
            onChange={(e) => setNewNama(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Tingkatan Sekolah</label>
          <select
            className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-indigo-500"
            value={newTingkat}
            onChange={(e) => setNewTingkat(e.target.value as any)}
          >
            <option value="10">Kelas 10 (Fase E)</option>
            <option value="11">Kelas 11 (Fase F - MIPA/IPS)</option>
            <option value="12">Kelas 12 (Fase F - MIPA/IPS)</option>
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="w-full text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2.5 flex items-center justify-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" /> Tambah Rombel
          </button>
        </div>
      </form>

      {/* Tabel Rombel */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500 font-semibold bg-slate-50/50">
              <th className="py-3 px-4">Tingkat</th>
              <th className="py-3 px-4">Nama Rombel / Kelas</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rombels.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-8 text-center text-slate-400 font-medium">
                  Belum ada data Rombel. Silakan tambahkan melalui form di atas.
                </td>
              </tr>
            ) : (
              rombels.map((rombel) => (
                <tr key={rombel.id} className="hover:bg-slate-50/30 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-slate-700">
                    {editingId === rombel.id ? (
                      <select
                        className="bg-white border border-slate-200 rounded px-2 py-1 text-sm text-slate-800"
                        value={editTingkat}
                        onChange={(e) => setEditTingkat(e.target.value as any)}
                      >
                        <option value="10">Kelas 10</option>
                        <option value="11">Kelas 11</option>
                        <option value="12">Kelas 12</option>
                      </select>
                    ) : (
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        rombel.tingkat === "10"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                          : rombel.tingkat === "11"
                          ? "bg-amber-50 text-amber-700 border border-amber-100"
                          : "bg-indigo-50 text-indigo-700 border border-indigo-100"
                      }`}>
                        Kelas {rombel.tingkat}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-slate-800">
                    {editingId === rombel.id ? (
                      <input
                        type="text"
                        className="bg-white border border-slate-200 rounded px-2 py-1 text-sm text-slate-800 w-full max-w-xs"
                        value={editNama}
                        onChange={(e) => setEditNama(e.target.value)}
                      />
                    ) : (
                      <span className="font-semibold">{rombel.nama}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {editingId === rombel.id ? (
                      <div className="flex gap-1.5 justify-end">
                        <button
                          onClick={() => handleSaveEdit(rombel.id)}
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
                          onClick={() => startEdit(rombel)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer transition-colors"
                          title="Ubah Rombel"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(rombel.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                          title="Hapus Rombel"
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

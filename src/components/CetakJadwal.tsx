import React from "react";
import { Rombel, Teacher, JadwalSlot, ConstraintSettings, KopSuratConfig } from "../types";

interface CetakJadwalProps {
  rombels: Rombel[];
  teachers: Teacher[];
  schedules: JadwalSlot[];
  settings: ConstraintSettings;
  cetakMode: "rombel" | "guru";
  kopSurat: KopSuratConfig;
}

export default function CetakJadwal({
  rombels,
  teachers,
  schedules,
  settings,
  cetakMode,
  kopSurat,
}: CetakJadwalProps) {
  const listJam = Array.from({ length: settings.jamPerHari }, (_, idx) => idx + 1);
  const listHari = settings.hariSekolah;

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

  return (
    <div className="hidden print:block bg-white text-black text-xs font-sans p-0 m-0" id="cetak-jadwal-printout">
      {cetakMode === "rombel" ? (
        // JADWAL PER ROMBEL (KELAS)
        rombels.map((rombel) => (
          <div key={rombel.id} className="print-page-break p-4 mx-auto w-full max-w-[21cm] bg-white">
            
            {/* KOP SURAT FORMAL INDONESIA */}
            <div className="text-center mb-6 pl-4 pr-4 text-black border-b-[3px] border-black pb-2 relative">
              <h4 className="text-[10px] font-bold uppercase tracking-wider m-0 leading-tight">{kopSurat.pemerintah}</h4>
              <h3 className="text-[11px] font-bold uppercase tracking-wider m-0 mt-0.5 leading-tight">{kopSurat.dinas}</h3>
              <h2 className="text-sm font-extrabold uppercase tracking-widest m-0 mt-1 leading-snug">{kopSurat.sekolah}</h2>
              <p className="text-[8px] text-slate-800 italic m-0 mt-1 font-medium">
                {kopSurat.alamat}
              </p>
              {/* Double border effect */}
              <div className="absolute left-0 right-0 bottom-[-5px] border-b border-black"></div>
            </div>

            {/* JUDUL JADWAL */}
            <div className="text-center mt-6 mb-6">
              <h1 className="text-sm font-extrabold uppercase tracking-wider underline text-black">
                JADWAL PELAJARAN KELAS (ROMBEL)
              </h1>
              <p className="text-xs font-bold mt-1 text-black">
                KELAS: {rombel.nama.toUpperCase()} (TINGKAT {rombel.tingkat})
              </p>
              <p className="text-[9px] text-slate-800 italic mt-0.5 font-medium">
                Tahun Ajaran 2026/2027 - Agenda Akademik Resmi Sekolah
              </p>
            </div>

            {/* MATRIKS TABEL DENGAN TINGKAT LEGIBILITAS TINGGI (HITAM-PUTIH) */}
            <table className="w-full text-center border-collapse border-2 border-black text-[10px] my-4 bg-white">
              <thead>
                <tr className="bg-slate-100/70 border-b-2 border-black">
                  <th className="border-2 border-black py-2.5 px-1 font-extrabold text-black uppercase w-20 tracking-wider">
                    HARI
                  </th>
                  {listJam.map((jam) => (
                    <th key={jam} className="border-2 border-black py-2.5 px-0.5 font-extrabold text-black w-24">
                      JAM KE-{jam}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {listHari.map((hari) => (
                  <tr key={hari} className="border-b border-black">
                    <td className="border-2 border-black py-3 px-1 font-extrabold bg-slate-50 text-black uppercase tracking-wide">
                      {hari}
                    </td>
                    {listJam.map((jam) => {
                      const slot = getSlotRombel(rombel.id, hari, jam);
                      return (
                        <td key={jam} className="border-2 border-black p-1.5 text-center h-20 leading-tight select-none">
                          {slot ? (
                            <div className="flex flex-col justify-between h-full bg-slate-50/40 p-1 rounded">
                              <div className="font-bold text-black text-[10px] uppercase tracking-wide border-b border-slate-300 pb-1 mb-1 leading-snug">
                                {slot.mapelName}
                              </div>
                              <div className="text-[9px] text-slate-900 font-extrabold mt-0.5 whitespace-normal">
                                👤 {slot.guruNama.split(",")[0]}
                              </div>
                              {slot.labNama && (
                                <div className="text-[8px] text-indigo-900 font-extrabold uppercase mt-1 px-1 bg-indigo-50 border border-indigo-200 rounded-sm inline-block mx-auto">
                                  📍 LAB: {slot.labNama.substring(0, 11)}
                                </div>
                              )}
                              {slot.isCombined && (
                                <div className="text-[8px] text-emerald-950 font-black uppercase mt-0.5 px-1 bg-emerald-50 border border-emerald-200 rounded-sm inline-block mx-auto">
                                  GABUNGAN
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 font-normal italic">-</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>

            {/* SPACE TANDA TANGAN KEPALA SEKOLAH DAN KAMPUS */}
            <div className="mt-8 flex justify-between px-6 text-black">
              <div>
                <p className="text-[9px] font-medium">{kopSurat.mengetahui}</p>
                <p className="font-bold text-[9px] mt-0.5">{kopSurat.jabatanKiri}</p>
                <div className="h-14"></div>
                <p className="font-bold text-[9px] underline">{kopSurat.namaKiri}</p>
                <p className="text-[8px] text-slate-800">{kopSurat.nipKiri}</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-medium">{kopSurat.tempatTanggal}</p>
                <p className="font-bold text-[9px] mt-0.5">{kopSurat.jabatanKanan}</p>
                <div className="h-14"></div>
                <p className="font-bold text-[9px] underline">{kopSurat.namaKanan}</p>
                <p className="text-[8px] text-slate-800">{kopSurat.nipKanan}</p>
              </div>
            </div>

          </div>
        ))
      ) : (
        // JADWAL PRIBADI PER GURU
        teachers.map((teacher) => (
          <div key={teacher.id} className="print-page-break p-4 mx-auto w-full max-w-[21cm] bg-white">
            
            {/* KOP SURAT FORMAL INDONESIA */}
            <div className="text-center mb-6 pl-4 pr-4 text-black border-b-[3px] border-black pb-2 relative">
              <h4 className="text-[10px] font-bold uppercase tracking-wider m-0 leading-tight">{kopSurat.pemerintah}</h4>
              <h3 className="text-[11px] font-bold uppercase tracking-wider m-0 mt-0.5 leading-tight">{kopSurat.dinas}</h3>
              <h2 className="text-sm font-extrabold uppercase tracking-widest m-0 mt-1 leading-snug">{kopSurat.sekolah}</h2>
              <p className="text-[8px] text-slate-800 italic m-0 mt-1 font-medium">
                {kopSurat.alamat}
              </p>
              <div className="absolute left-0 right-0 bottom-[-5px] border-b border-black"></div>
            </div>

            {/* JUDUL JADWAL */}
            <div className="text-center mt-6 mb-6">
              <h1 className="text-sm font-extrabold uppercase tracking-wider underline text-black">
                JADWAL MENGAJAR GURU (INDIVIDUAL)
              </h1>
              <p className="text-xs font-bold mt-1 text-black uppercase">
                PELAJAR / GURU: {teacher.nama.toUpperCase()}
              </p>
              <p className="text-[9px] text-slate-800 italic mt-0.5 font-medium">
                Tahun Ajaran 2026/2027 - Agenda Mengajar & Kedisiplinan Kerja Guru
              </p>
            </div>

            {/* MATRIKS TABEL UNTUK GURU */}
            <table className="w-full text-center border-collapse border-2 border-black text-[10px] my-4 bg-white">
              <thead>
                <tr className="bg-slate-100/70 border-b-2 border-black">
                  <th className="border-2 border-black py-2.5 px-1 font-extrabold text-black uppercase w-20 tracking-wider">
                    HARI
                  </th>
                  {listJam.map((jam) => (
                    <th key={jam} className="border-2 border-black py-2.5 px-0.5 font-extrabold text-black w-24">
                      JAM KE-{jam}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {listHari.map((hari) => (
                  <tr key={hari} className="border-b border-black">
                    <td className="border-2 border-black py-3 px-1 font-extrabold bg-slate-50 text-black uppercase tracking-wide">
                      {hari}
                    </td>
                    {listJam.map((jam) => {
                      const slot = getSlotGuru(teacher.id, hari, jam);
                      return (
                        <td key={jam} className="border-2 border-black p-1.5 text-center h-20 leading-tight select-none">
                          {slot ? (
                            <div className="flex flex-col justify-between h-full bg-slate-50/40 p-1 rounded">
                              <div className="font-bold text-black text-[10px] uppercase tracking-wide border-b border-slate-300 pb-1 mb-1 leading-snug">
                                {slot.mapelName}
                              </div>
                              <div className="text-[10px] text-slate-900 font-extrabold mt-0.5">
                                🏫 KELAS: {slot.rombelNama}
                              </div>
                              {slot.labNama && (
                                <div className="text-[8px] text-amber-950 font-extrabold uppercase mt-1 px-1 bg-amber-50 border border-amber-200 rounded-sm inline-block mx-auto">
                                  🏢 RUANG: {slot.labNama}
                                </div>
                              )}
                              {slot.isCombined && (
                                <div className="text-[8px] text-emerald-950 font-black uppercase mt-0.5 px-1 bg-emerald-50 border border-emerald-200 rounded-sm inline-block mx-auto">
                                  GABUNGAN
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 font-normal italic">-</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>

            {/* SPACE TANDA TANGAN */}
            <div className="mt-8 flex justify-between px-6 text-black">
              <div>
                <p className="text-[9px] font-medium">{kopSurat.mengetahui}</p>
                <p className="font-bold text-[9px] mt-0.5">{kopSurat.jabatanKiri}</p>
                <div className="h-14"></div>
                <p className="font-bold text-[9px] underline">{kopSurat.namaKiri}</p>
                <p className="text-[8px] text-slate-800">{kopSurat.nipKiri}</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-medium">{kopSurat.tempatTanggal}</p>
                <p className="font-bold text-[9px] mt-0.5">{kopSurat.jabatanKanan}</p>
                <div className="h-14"></div>
                <p className="font-bold text-[9px] underline">{kopSurat.namaKanan}</p>
                <p className="text-[8px] text-slate-800">{kopSurat.nipKanan}</p>
              </div>
            </div>

          </div>
        ))
      )}
    </div>
  );
}

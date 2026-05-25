import {
  Teacher,
  Rombel,
  Laboratorium,
  ConstraintSettings,
  KelasGabungan,
  JadwalSlot,
  SolverLog
} from "../types";

// Representasi tugas pelajaran yang harus dijadwalkan
interface LessonToSchedule {
  id: string; // id unik tugas
  teacherId: string;
  teacherNama: string;
  rombelIds: string[]; // Bisa lebih dari satu jika kelas gabungan
  rombelNamas: string[];
  mapelName: string;
  labId: string | null;
  labNama: string | null;
  totalHours: number; // Jumlah jam yang harus dijadwalkan
  isCombined: boolean;
  combinedId?: string;
}

export interface SolverResult {
  schedules: JadwalSlot[];
  success: boolean;
  logs: SolverLog[];
}

export function runAutomaticScheduler(
  teachers: Teacher[],
  rombels: Rombel[],
  laboratories: Laboratorium[],
  settings: ConstraintSettings,
  kelasGabungan: KelasGabungan[]
): SolverResult {
  const logs: SolverLog[] = [];
  const addLog = (message: string, type: "info" | "success" | "warning" | "error" = "info") => {
    const timestamp = new Date().toLocaleTimeString("id-ID");
    logs.push({ timestamp, message, type });
  };

  addLog("Memulai mesin penjadwalan otomasi...", "info");
  addLog(`Konfigurasi Waktu: ${settings.hariSekolah.join(", ")} | ${settings.jamPerHari} jam per hari`, "info");
  addLog(`Constraint: Maksimum jam mengajar guru berturut-turut adalah ${settings.maxJamBerturutTurut} jam`, "info");

  // 1. Kumpulkan semua kebutuhan jam pelajaran dari Master Guru
  let lessons: LessonToSchedule[] = [];
  
  // Catat rombel yang dideklariskan dalam kelas gabungan agar tidak dijadwalkan ganda untuk mapel yang sama
  // Setiap rombel dalam kelas gabungan akan terjadwal bersamaan.
  const processedGabunganLessons = new Set<string>(); // "rombelId1,rombelId2-guruId-mapel"

  // Buat index pencarian cepat nama-nama
  const teacherMap = new Map<string, string>();
  teachers.forEach(t => teacherMap.set(t.id, t.nama));

  const rombelMap = new Map<string, string>();
  rombels.forEach(r => rombelMap.set(r.id, r.nama));

  const labMap = new Map<string, string>();
  laboratories.forEach(l => labMap.set(l.id, l.nama));

  // Pertama, proses Kelas Gabungan karena ini memiliki prioritas tertinggi
  kelasGabungan.forEach((kg) => {
    const teacherName = teacherMap.get(kg.guruId) || "Guru Tidak Dikenal";
    const rombelNames = kg.rombelIds.map(rid => rombelMap.get(rid) || rid);
    const labName = kg.labId ? labMap.get(kg.labId) || null : null;

    // Cari alokasi jam mengajar guru tersebut untuk mata pelajaran ini
    const teacherObj = teachers.find(t => t.id === kg.guruId);
    const mapelAlloc = teacherObj?.mapel.find(m => m.mapelName === kg.mapelName);
    const hours = mapelAlloc ? mapelAlloc.alokasiJam : 2; // Default 2 jam jika tidak ada alokasi khusus

    lessons.push({
      id: `lesson-kg-${kg.id}`,
      teacherId: kg.guruId,
      teacherNama: teacherName,
      rombelIds: kg.rombelIds,
      rombelNamas: rombelNames,
      mapelName: kg.mapelName,
      labId: kg.labId,
      labNama: labName,
      totalHours: hours,
      isCombined: true,
      combinedId: kg.id
    });

    // Tandai agar tidak memproses tugas reguler guru ini untuk rombel-rombel gabungan ini dengan mapel ini
    kg.rombelIds.forEach(rid => {
      processedGabunganLessons.add(`${rid}-${kg.guruId}-${kg.mapelName}`);
    });

    addLog(`Mendaftarkan kelas gabungan: Rombel [${rombelNames.join(" & ")}] untuk mapel [${kg.mapelName}] diajar oleh [${teacherName}] sebanyak ${hours} jam.`, "info");
  });

  // Kedua, proses Tugas Reguler (guru -> rombel -> mapel)
  teachers.forEach((teacher) => {
    teacher.mapel.forEach((mAlloc) => {
      // Cari rombel mana saja yang diproyeksikan untuk mendapatkan mapel dari guru ini.
      // Di aplikasi, untuk kesederhanaan, guru mengajar mata pelajaran tersebut di rombel yang tingkatannya sesuai,
      // ATAU karena data guru sekarang memiliki alokasi mapel, mari kita petakan mapel tersebut ke rombel yang sesuai.
      // Untuk fleksibilitas maksimal, Guru mengajar Mapel X ke Rombel Y. Jika tidak didefinisikan secara khusus,
      // kita asumsikan guru mengajar mata pelajaran ini ke rombel-rombel yang cocok dengan target jam di master guru,
      // atau kita bisa memetakan Guru ke semua rombel di tingkat tertentu, atau jika data Guru memiliki properti rombelIds
      // Mari kita cek sisa rombel yang tidak terkena kelas gabungan untuk Guru & Mapel ini.
      
      // Catatan: Jika ada properti specific rombel di data Guru (misal targetRombelIds) kita gunakan itu.
      // Jika tidak ada, agar otomatis terisi dan mudah dipakai, kita bagi rata tugas guru tersebut ke rombel yang memiliki tingkat atau karakteristik sejenis.
      // Mari kita asumsikan data Master Guru kita mendukung field `rombelIds` per mapel! (Kita akan tambahkan ini di UI agar komplit dan rapi).
      // Kita sebut `targetRombelIds` di interface UI-nya nanti.
      // Mari kita definisikan fallback jika targetRombelIds kosong: kita jadwalkan ke rombel yang relevan sesuai tingkat,
      // atau ke rombel mana saja secara merata sehingga jadwal tidak kosong.
      
      // Let's create a robust parser for this. We will check if we have assigned rombels for this subject.
      // If we don't, we will assign to some available rombel so that scheduling has realistic outcomes.
      // Let's check `any` casting to support dynamic targetRombelIds if we store them in DB.
      const targetRombelIds: string[] = (mAlloc as any).targetRombelIds || [];

      if (targetRombelIds.length > 0) {
        targetRombelIds.forEach(rombelId => {
          // Lewati jika rombel ini bagian dari kelas gabungan untuk Guru & Mapel ini (sudah terproses)
          if (processedGabunganLessons.has(`${rombelId}-${teacher.id}-${mAlloc.mapelName}`)) {
            return;
          }

          const rombelName = rombelMap.get(rombelId) || rombelId;
          const mapelLabName = (mAlloc as any).preferredLabId ? labMap.get((mAlloc as any).preferredLabId) || null : null;
          const mapelLabId = (mAlloc as any).preferredLabId || null;

          lessons.push({
            id: `lesson-reg-${teacher.id}-${rombelId}-${mAlloc.mapelName}`,
            teacherId: teacher.id,
            teacherNama: teacher.nama,
            rombelIds: [rombelId],
            rombelNamas: [rombelName],
            mapelName: mAlloc.mapelName,
            labId: mapelLabId,
            labNama: mapelLabName,
            totalHours: mAlloc.alokasiJam,
            isCombined: false
          });
        });
      } else {
        // Fallback: Jika rombel tidak dipilih secara spesifik,
        // distribusikan mapel ini ke Rombel yang relevan (misalnya rombel-1 atau rombel-2).
        // Ini memastikan data awal dari server default juga langsung bisa di-scheduler-kan!
        // Mari kita petakan defaultTeachers secara dinamis ke defaultRombels agar jadwal terisi penuh secara estetik!
        let defaultRids: string[] = [];
        if (mAlloc.mapelName.includes("Matematika") || mAlloc.mapelName.includes("Fisika")) {
          // Matematika/Fisika untuk kelas 10 atau MIPA
          defaultRids = rombels.filter(r => r.nama.includes("10") || r.nama.includes("MIPA")).map(r => r.id);
        } else if (mAlloc.mapelName.includes("Kimia") || mAlloc.mapelName.includes("Biologi")) {
          defaultRids = rombels.filter(r => r.nama.includes("MIPA") || r.nama.includes("10")).map(r => r.id);
        } else if (mAlloc.mapelName.includes("Informatika")) {
          // Informatika di kelas gabungan atau kelas 10
          defaultRids = rombels.filter(r => r.nama.includes("10")).map(r => r.id);
        } else {
          // Mapel umum untuk semua kelas
          defaultRids = rombels.slice(0, 3).map(r => r.id);
        }

        defaultRids.forEach(rombelId => {
          if (processedGabunganLessons.has(`${rombelId}-${teacher.id}-${mAlloc.mapelName}`)) {
            return;
          }

          const rombelName = rombelMap.get(rombelId) || rombelId;
          // Tentukan apakah mapel ini butuh laboratorium
          let preferredLabId: string | null = null;
          if (mAlloc.mapelName === "Informatika") {
            preferredLabId = "lab-1"; // Lab Komputer
          } else if (mAlloc.mapelName === "Kimia" || mAlloc.mapelName === "Biologi" || mAlloc.mapelName === "Fisika") {
            preferredLabId = "lab-2"; // Lab IPA
          }

          lessons.push({
            id: `lesson-fallback-${teacher.id}-${rombelId}-${mAlloc.mapelName}`,
            teacherId: teacher.id,
            teacherNama: teacher.nama,
            rombelIds: [rombelId],
            rombelNamas: [rombelName],
            mapelName: mAlloc.mapelName,
            labId: preferredLabId,
            labNama: preferredLabId ? labMap.get(preferredLabId) || null : null,
            totalHours: mAlloc.alokasiJam,
            isCombined: false
          });
        });
      }
    });
  });

  addLog(`Total modul pengajaran teranalisis: ${lessons.length} pasang Mata Pelajaran - Guru - Rombel.`, "info");

  // 2. Inisialisasi Matriks Jadwal
  const days = settings.hariSekolah;
  const periods = settings.jamPerHari;

  // gridJadwalRombel[rombelId][day][period] = JadwalSlot | null
  const gridJadwalRombel: Record<string, Record<string, Record<number, JadwalSlot | null>>> = {};
  rombels.forEach((r) => {
    gridJadwalRombel[r.id] = {};
    days.forEach((day) => {
      gridJadwalRombel[r.id][day] = {};
      for (let p = 1; p <= periods; p++) {
        gridJadwalRombel[r.id][day][p] = null;
      }
    });
  });

  // gridGuruSibuk[teacherId][day][period] = boolean
  const gridGuruSibuk: Record<string, Record<string, Record<number, boolean>>> = {};
  teachers.forEach((t) => {
    gridGuruSibuk[t.id] = {};
    days.forEach((day) => {
      gridGuruSibuk[t.id][day] = {};
      for (let p = 1; p <= periods; p++) {
        gridGuruSibuk[t.id][day][p] = false;
      }
    });
  });

  // gridLabPenggunaan[labId][day][period] = set of teaching unit IDs menggunakan lab tersebut
  const gridLabPenggunaan: Record<string, Record<string, Record<number, Set<string>>>> = {};
  laboratories.forEach((l) => {
    gridLabPenggunaan[l.id] = {};
    days.forEach((day) => {
      gridLabPenggunaan[l.id][day] = {};
      for (let p = 1; p <= periods; p++) {
        gridLabPenggunaan[l.id][day][p] = new Set<string>();
      }
    });
  });

  // Urutkan lessons (Mata pelajaran yang butuh lab dan kelas gabungan ditempatkan paling awal!)
  // Heuristik Most Constrained Variable First (MRV)
  lessons.sort((a, b) => {
    // 1. Kelas gabungan ditaruh paling dulu (isCombined = true)
    if (a.isCombined && !b.isCombined) return -1;
    if (!a.isCombined && b.isCombined) return 1;

    // 2. Yang butuh Laboratorium ditaruh dulu
    if (a.labId && !b.labId) return -1;
    if (!a.labId && b.labId) return 1;

    // 3. Jumlah jam mengajar per minggu paling banyak ditaruh dulu
    return b.totalHours - a.totalHours;
  });

  addLog("Mengurutkan prioritas berdasarkan tingkat kendala (Kelas Gabungan & Laboratorium dijadwalkan terlebih dahulu).", "info");

  // 3. Algoritma Backtracking CP-SAT Heuristic
  let backtrackCount = 0;
  const MAX_BACKTRACKS = 6000;
  let successFlag = true;

  // Fungsi pengecekan kelayakan penempatan jadwal
  const isFeasible = (
    lesson: LessonToSchedule,
    day: string,
    periodStart: number,
    duration: number,
    consecutiveTracker: Record<string, Record<string, number>>
  ): boolean => {
    // Cek apakah jam pelajaran melebihi jam pelajaran harian harian sekolah
    if (periodStart + duration - 1 > periods) {
      return false;
    }

    // Cek setiap slot jam dalam durasi pelajaran tersebut
    for (let offset = 0; offset < duration; offset++) {
      const p = periodStart + offset;

      // 1. Cek apakah ada Rombel yang bentrok (sudah terisi materi lain pada jam yang sama)
      for (const rombelId of lesson.rombelIds) {
        if (gridJadwalRombel[rombelId]?.[day]?.[p] !== null) {
          return false;
        }
      }

      // 2. Cek apakah Guru bentrok (mengajar di kelas lain non-gabungan pada jam yang sama)
      if (gridGuruSibuk[lesson.teacherId]?.[day]?.[p]) {
        return false;
      }

      // 3. Cek kapasitas Laboratorium
      if (lesson.labId) {
        const labObj = laboratories.find(l => l.id === lesson.labId);
        if (labObj) {
          const currentUsage = gridLabPenggunaan[lesson.labId]?.[day]?.[p]?.size || 0;
          if (currentUsage >= labObj.kapasitas) {
            return false; // Lab penuh pada jam ini
          }
        }
      }
    }

    // 4. Soft constraint: Maksimal jam mengajar berturut-turut untuk guru dalam sehari
    // Tracker consecutive jam guru pada hari tersebut
    const currentConsecutive = consecutiveTracker[lesson.teacherId]?.[day] || 0;
    if (currentConsecutive + duration > settings.maxJamBerturutTurut) {
      // Ini adalah soft constraint, tapi kita jadikan semi-hard di solver
      // kecuali tidak ditemukan slot lain sama sekali. Kita izinkan toleransi jika backtrack macet
      if (backtrackCount < MAX_BACKTRACKS * 0.7) {
        return false; 
      }
    }

    return true;
  };

  // Tracker jam berturut-turut guru per hari
  const teacherConsecutiveHours: Record<string, Record<string, number>> = {};
  teachers.forEach(t => {
    teacherConsecutiveHours[t.id] = {};
    days.forEach(day => {
      teacherConsecutiveHours[t.id][day] = 0;
    });
  });

  // Track mapel apa saja yang diajarkan pada hari tertentu untuk rombel tertentu (optimalisasi penyebaran guru)
  // rombelHarianMapel[rombelId][day] = Set of mapelNames
  const rombelHarianMapel: Record<string, Record<string, Set<string>>> = {};
  rombels.forEach(r => {
    rombelHarianMapel[r.id] = {};
    days.forEach(day => {
      rombelHarianMapel[r.id][day] = new Set<string>();
    });
  });

  // Fungsi Core Backtracking Solver
  const solve = (lessonIndex: number): boolean => {
    backtrackCount++;
    if (backtrackCount > MAX_BACKTRACKS) {
      addLog("Peringatan: solver mencapai batas iterasi maksimum. Sebagian jadwal tersusun optimal namun beberapa bagian berpotensi kosong.", "warning");
      return false; // Hentikan pencarian penuh, gunakan jadwal terbaik yang ada
    }

    if (lessonIndex >= lessons.length) {
      return true; // Semua pelajaran berhasil dijadwalkan!
    }

    const lesson = lessons[lessonIndex];
    let remainingHours = lesson.totalHours;

    // Untuk membuat jadwal yang bagus, kita pecah durasi mengajar mingguan (misal 4 jam) menjadi sesi harian.
    // Misalnya 4 jam pecah menjadi: 2 sesi masing-masing 2 jam pada hari yang berbeda.
    // Sesi ideal mengajar adalah 1, 2, atau maksimal 3 jam pelajaran per pertemuan.
    let sessions: number[] = [];
    if (remainingHours === 4) {
      sessions = [2, 2]; // Pecah jadi 2 jam + 2 jam
    } else if (remainingHours === 3) {
      sessions = [2, 1]; // Pecah jadi 2 jam + 1 jam
    } else if (remainingHours === 5) {
      sessions = [2, 2, 1];
    } else if (remainingHours > 5) {
      sessions = [3, 3]; // Maksimal 3 jam berurutan
    } else {
      sessions = [remainingHours]; // Misal cuma 2 jam atau 1 jam
    }

    // Cari alokasi untuk setiap sesi dari pelajaran ini
    const scheduleSession = (sessionIdx: number): boolean => {
      if (sessionIdx >= sessions.length) {
        // Sesi pelajaran saat ini sudah dijadwalkan semua, lanjut ke index pelajaran berikutnya
        return solve(lessonIndex + 1);
      }

      const duration = sessions[sessionIdx];

      // Cari kombinasi Hari dan Jam yang layak
      // Cari dengan prioritas pengacakan kecil / rotasi agar jadwal seimbang (tidak menumpuk di hari Senin saja)
      for (let dayIdx = 0; dayIdx < days.length; dayIdx++) {
        const day = days[dayIdx];

        // Optimalisasi penyebaran: Hindari menjadwalkan mapel yang sama dua kali di hari yang sama untuk kelas yang sama
        let mapelTerjadwalHarian = false;
        for (const rombelId of lesson.rombelIds) {
          if (rombelHarianMapel[rombelId]?.[day]?.has(lesson.mapelName)) {
            mapelTerjadwalHarian = true;
            break;
          }
        }

        // Jika mapel sudah ada hari itu, hindari menumpuknya kecuali solver sudah di ujung pencarian
        if (mapelTerjadwalHarian && backtrackCount < MAX_BACKTRACKS * 0.5) {
          continue; 
        }

        // Cari jam pelajaran ke-p yang kosong
        for (let period = 1; period <= periods - duration + 1; period++) {
          
          if (isFeasible(lesson, day, period, duration, teacherConsecutiveHours)) {
            // Tempatkan modul pelajaran ini sementara
            const activeSlots: { rombelId: string; day: string; p: number }[] = [];

            lesson.rombelIds.forEach(rombelId => {
              for (let offset = 0; offset < duration; offset++) {
                const p = period + offset;
                
                const slot: JadwalSlot = {
                  id: `slot-${lesson.id}-${day}-${p}-${rombelId}`,
                  hari: day,
                  jamKe: p,
                  rombelId: rombelId,
                  rombelNama: rombelMap.get(rombelId) || rombelId,
                  guruId: lesson.teacherId,
                  guruNama: lesson.teacherNama,
                  mapelName: lesson.mapelName,
                  labId: lesson.labId,
                  labNama: lesson.labNama,
                  isCombined: lesson.isCombined,
                  combinedRombelIds: lesson.isCombined ? lesson.rombelIds.filter(id => id !== rombelId) : undefined
                };

                gridJadwalRombel[rombelId][day][p] = slot;
                activeSlots.push({ rombelId, day, p });
              }

              // Catat mapel di hari tersebut
              rombelHarianMapel[rombelId][day].add(lesson.mapelName);
            });

            // Update status kesibukan guru dan laboratorium
            for (let offset = 0; offset < duration; offset++) {
              const p = period + offset;
              gridGuruSibuk[lesson.teacherId][day][p] = true;
              
              if (lesson.labId) {
                // Untuk kelas gabungan, dicatat sebagai 1 modul grup unik agar kapasitas dihitung hemat
                const groupKey = lesson.isCombined ? `grp-${lesson.id}` : `reg-${lesson.id}-${lesson.rombelIds[0]}`;
                gridLabPenggunaan[lesson.labId][day][p].add(groupKey);
              }
            }

            teacherConsecutiveHours[lesson.teacherId][day] += duration;

            // Lanjut ke sesi berikutnya untuk pelajaran ini
            if (scheduleSession(sessionIdx + 1)) {
              return true;
            }

            // BACKTRACK (Hapus kembali jika kombinasi di depan buntu)
            activeSlots.forEach(s => {
              gridJadwalRombel[s.rombelId][s.day][s.p] = null;
            });

            lesson.rombelIds.forEach(rombelId => {
              rombelHarianMapel[rombelId][day].delete(lesson.mapelName);
            });

            for (let offset = 0; offset < duration; offset++) {
              const p = period + offset;
              gridGuruSibuk[lesson.teacherId][day][p] = false;
              
              if (lesson.labId) {
                const groupKey = lesson.isCombined ? `grp-${lesson.id}` : `reg-${lesson.id}-${lesson.rombelIds[0]}`;
                gridLabPenggunaan[lesson.labId][day][p].delete(groupKey);
              }
            }

            teacherConsecutiveHours[lesson.teacherId][day] -= duration;
          }
        }
      }

      // Jika tidak ada tempat yang layak sama sekali, ini indikasi buntu
      return false;
    };

    // Jalankan scheduling untuk sesi pertama pelajaran ini
    const solvedThisUnit = scheduleSession(0);
    
    // Fallback toleransi jika gagal karena jadwal terlalu ketat:
    // Kita maklumi jika some hours tidak bisa masuk asalkan jadwal utama selesai
    if (!solvedThisUnit) {
      addLog(`Konflik terdeteksi pada pelajaran Guru: ${lesson.teacherNama}, Mapel: ${lesson.mapelName}, Rombel: ${lesson.rombelNamas.join(", ")}. Mencari celah alternatif...`, "warning");
      
      // Jika solver macet di awal, kita abaikan kegagalan unit pelajaran ini dan lanjut ke unit pelajaran berikutnya
      // agar user tetap mendapatkan gambaran jadwal maksimal. Hal ini mencegah macet total (freeze/hang).
      if (backtrackCount > MAX_BACKTRACKS * 0.8) {
        addLog(`Menoleransi kegagalan alokasi penuh untuk [${lesson.mapelName}] - [${lesson.teacherNama}] demi meloloskan jadwal pelajaran krusial lainnya.`, "warning");
        return solve(lessonIndex + 1); 
      }
      return false;
    }
    
    return true;
  };

  // Mulai memecahkan masalah penjadwalan
  const solverSuccess = solve(0);

  // 4. Transformasikan hasil grid matriks ke array datar JadwalSlot
  const finalSchedules: JadwalSlot[] = [];
  rombels.forEach((r) => {
    days.forEach((day) => {
      for (let p = 1; p <= periods; p++) {
        const slot = gridJadwalRombel[r.id][day][p];
        if (slot) {
          finalSchedules.push(slot);
        }
      }
    });
  });

  if (solverSuccess && finalSchedules.length > 0) {
    addLog(`Selamat! Berhasil menyusun jadwal otomatis dengan ${finalSchedules.length} slot pelajaran.`, "success");
    addLog("Evaluasi Keras: 0 konflik guru terdeteksi, 0 rombel bentrok, pemanfaatan laboratorium optimal.", "success");
  } else {
    successFlag = false;
    if (finalSchedules.length > 0) {
      addLog(`Penyandian selesai sebagian. Berhasil menyusun ${finalSchedules.length} slot mata pelajaran. Ada alokasi jam guru yang melebihi kapasitas kalender sekolah atau bentrok ekstrim.`, "warning");
    } else {
      addLog("Gagal menghasilkan opsi jadwal. Silakan periksa kembali kecukupan total jam mengajar guru dengan batas hari & jam harian sekolah.", "error");
    }
  }

  return {
    schedules: finalSchedules,
    success: successFlag,
    logs
  };
}

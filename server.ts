import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { DatabaseState, MapelAlokasi } from "./src/types";

// Setup directory for data storage
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "database.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Data default Indonesia yang lengkap dan realistis
const defaultSettings = {
  hariSekolah: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"],
  jamPerHari: 8,
  maxJamBerturutTurut: 3,
};

const defaultTeachers = [
  {
    id: "guru-1",
    nama: "Drs. Akhmad Syaifudin, M.Pd.",
    mapel: [
      { mapelName: "Matematika Wajib", alokasiJam: 4 },
      { mapelName: "Matematika Peminatan", alokasiJam: 3 }
    ]
  },
  {
    id: "guru-2",
    nama: "Siti Aminah, S.Pd.",
    mapel: [
      { mapelName: "Bahasa Indonesia", alokasiJam: 4 },
      { mapelName: "Bahasa Inggris", alokasiJam: 3 }
    ]
  },
  {
    id: "guru-3",
    nama: "Budi Utomo, M.T.",
    mapel: [
      { mapelName: "Informatika", alokasiJam: 3 },
      { mapelName: "Fisika", alokasiJam: 4 }
    ]
  },
  {
    id: "guru-4",
    nama: "Dewi Sri Lestari, M.Si.",
    mapel: [
      { mapelName: "Kimia", alokasiJam: 3 },
      { mapelName: "Biologi", alokasiJam: 3 }
    ]
  },
  {
    id: "guru-5",
    nama: "Eko Prasetyo, S.Pd.",
    mapel: [
      { mapelName: "Pendidikan Jasmani", alokasiJam: 2 },
      { mapelName: "Sejarah Indonesia", alokasiJam: 2 }
    ]
  },
  {
    id: "guru-6",
    nama: "Rian Hidayat, M.Kom.",
    mapel: [
      { mapelName: "Informatika", alokasiJam: 4 }
    ]
  }
];

const defaultRombels = [
  { id: "rombel-1", nama: "10-A", tingkat: "10" as const },
  { id: "rombel-2", nama: "10-B", tingkat: "10" as const },
  { id: "rombel-3", nama: "11-MIPA 1", tingkat: "11" as const },
  { id: "rombel-4", nama: "11-IPS", tingkat: "11" as const },
  { id: "rombel-5", nama: "12-MIPA", tingkat: "12" as const },
  { id: "rombel-6", nama: "12-IPS", tingkat: "12" as const }
];

const defaultLaboratories = [
  { id: "lab-1", nama: "Lab Komputer Utama", kapasitas: 2 },
  { id: "lab-2", nama: "Lab IPA Terpadu", kapasitas: 1 }
];

const defaultKelasGabungan = [
  {
    id: "gabungan-1",
    rombelIds: ["rombel-5", "rombel-6"], // menggabung kelas 12-MIPA dan 12-IPS
    guruId: "guru-6", // Rian Hidayat, M.Kom
    mapelName: "Informatika",
    labId: "lab-1" // Lab Komputer Utama
  }
];

const getInitialDB = (): DatabaseState => {
  return {
    teachers: defaultTeachers,
    rombels: defaultRombels,
    laboratories: defaultLaboratories,
    settings: defaultSettings,
    kelasGabungan: defaultKelasGabungan,
    schedules: []
  };
};

// Load database
let databaseMemory: DatabaseState = getInitialDB();

if (fs.existsSync(DB_FILE)) {
  try {
    const fileContent = fs.readFileSync(DB_FILE, "utf-8");
    databaseMemory = JSON.parse(fileContent);
    
    // Validasi data lama jika ada properties yang kosong
    if (!databaseMemory.teachers) databaseMemory.teachers = defaultTeachers;
    if (!databaseMemory.rombels) databaseMemory.rombels = defaultRombels;
    if (!databaseMemory.laboratories) databaseMemory.laboratories = defaultLaboratories;
    if (!databaseMemory.settings) databaseMemory.settings = defaultSettings;
    if (!databaseMemory.kelasGabungan) databaseMemory.kelasGabungan = defaultKelasGabungan;
    if (!databaseMemory.schedules) databaseMemory.schedules = [];
  } catch (error) {
    console.error("Gagal membaca database.json, menggunakan default.", error);
    databaseMemory = getInitialDB();
  }
} else {
  // Tulis file pertama kali
  fs.writeFileSync(DB_FILE, JSON.stringify(databaseMemory, null, 2), "utf-8");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json({ limit: "50mb" }));

  // API Endpoints
  app.get("/api/data", (req, res) => {
    res.json(databaseMemory);
  });

  app.post("/api/save", (req, res) => {
    try {
      const updatedData: DatabaseState = req.body;
      if (!updatedData) {
        return res.status(400).json({ error: "Data tidak boleh kosong" });
      }
      
      databaseMemory = {
        teachers: updatedData.teachers || [],
        rombels: updatedData.rombels || [],
        laboratories: updatedData.laboratories || [],
        settings: updatedData.settings || defaultSettings,
        kelasGabungan: updatedData.kelasGabungan || [],
        schedules: updatedData.schedules || []
      };

      fs.writeFileSync(DB_FILE, JSON.stringify(databaseMemory, null, 2), "utf-8");
      res.json({ success: true, message: "Data berhasil disimpan secara permanen." });
    } catch (error: any) {
      console.error("Error saving database:", error);
      res.status(500).json({ error: "Gagal menyimpan data ke sistem.", detail: error.message });
    }
  });

  // Reset database endpoint
  app.post("/api/reset", (req, res) => {
    try {
      databaseMemory = getInitialDB();
      fs.writeFileSync(DB_FILE, JSON.stringify(databaseMemory, null, 2), "utf-8");
      res.json({ success: true, message: "Pangkalan data berhasil direset ke mode default.", data: databaseMemory });
    } catch (error: any) {
      res.status(500).json({ error: "Gagal mereset data.", detail: error.message });
    }
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // Vite middleware for development or fallback static serving in production
  if (process.env.NODE_ENV !== "production") {
    console.log("Memulai server dalam mode pengembangan (Vite HMR)...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Memulai server dalam mode produksi...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SERVER] Berjalan di port ${PORT}`);
    console.log(`[DASHBOARD] Akses di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Gagal memulai server:", err);
});

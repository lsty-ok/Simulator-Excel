import { hashPasswordSync } from '../engine/crypto';
import { cellKey } from '../engine/spreadsheetEngine';
import type {
  Achievement,
  AppDatabase,
  CellData,
  ChatGroup,
  ChatMessage,
  Company,
  DailyMission,
  DatasetDefinition,
  Department,
  InventoryItem,
  LessonLevel,
  NPC,
  SheetData,
  TaskDefinition,
  UserAccount,
  UserProgress,
} from '../types/game';

function createRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function headerStyle(bgColor = '#107C41', textColor = '#FFFFFF') {
  return { bold: true, bgColor, textColor, border: true, align: 'center' as const };
}

function buildSalesNovemberDataset(): {
  dataset: DatasetDefinition;
  totals: {
    grandTotal: number;
    elektronik: number;
    furnitur: number;
    atk: number;
    countElektronik: number;
    avgTotal: number;
  };
} {
  const rng = createRng(202611);
  const customers = [
    'PT Nusantara Abadi',
    'CV Sinar Harapan',
    'Toko Cahaya Mandiri',
    'PT Karya Utama',
    'UD Berkah Jaya',
    'PT Mitra Solusi',
    'Koperasi Sejahtera',
    'PT Sentosa Makmur',
    'CV Bintang Timur',
    'PT Indo Kreatif',
    'Toko Maju Jaya',
    'PT Prima Niaga',
  ];

  const catalog: { name: string; category: 'Elektronik' | 'Furnitur' | 'ATK & Perlengkapan'; price: number }[] = [
    { name: 'Laptop Bisnis 14"', category: 'Elektronik', price: 8500000 },
    { name: 'Monitor LED 24"', category: 'Elektronik', price: 2150000 },
    { name: 'Printer Laser Jet', category: 'Elektronik', price: 3200000 },
    { name: 'Keyboard & Mouse Set', category: 'Elektronik', price: 450000 },
    { name: 'Kursi Kerja Ergonomis', category: 'Furnitur', price: 1850000 },
    { name: 'Meja Kantor Minimalis', category: 'Furnitur', price: 2400000 },
    { name: 'Lemari Arsip Besi', category: 'Furnitur', price: 1650000 },
    { name: 'Rak Dokumen Modular', category: 'Furnitur', price: 780000 },
    { name: 'Kertas A4 80gr (Dus)', category: 'ATK & Perlengkapan', price: 265000 },
    { name: 'Toner Printer Original', category: 'ATK & Perlengkapan', price: 620000 },
    { name: 'Paket Map & Binder (Box)', category: 'ATK & Perlengkapan', price: 195000 },
    { name: 'Papan Tulis Magnetik', category: 'ATK & Perlengkapan', price: 420000 },
  ];

  const cells: Record<string, CellData> = {};
  const headers = [
    'ID Transaksi',
    'Tanggal',
    'Nama Pelanggan',
    'Produk',
    'Kategori',
    'Jumlah',
    'Harga Satuan',
    'Total Penjualan',
  ];
  headers.forEach((h, c) => {
    cells[cellKey(0, c)] = { raw: h, style: headerStyle('#107C41', '#FFFFFF') };
  });

  let grandTotal = 0;
  let elektronik = 0;
  let furnitur = 0;
  let atk = 0;
  let countElektronik = 0;

  const rowCount = 150;
  for (let i = 0; i < rowCount; i++) {
    const r = i + 1;
    const day = String((i % 28) + 1).padStart(2, '0');
    const trxId = `TRX-${1101 + i}`;
    const dateStr = `2026-11-${day}`;
    const cust = customers[Math.floor(rng() * customers.length)];
    const item = catalog[Math.floor(rng() * catalog.length)];
    const qty = Math.floor(rng() * 8) + 1;
    const total = qty * item.price;

    grandTotal += total;
    if (item.category === 'Elektronik') {
      elektronik += total;
      countElektronik++;
    } else if (item.category === 'Furnitur') {
      furnitur += total;
    } else {
      atk += total;
    }

    cells[cellKey(r, 0)] = { raw: trxId, style: { border: true } };
    cells[cellKey(r, 1)] = { raw: dateStr, style: { border: true, align: 'center' } };
    cells[cellKey(r, 2)] = { raw: cust, style: { border: true } };
    cells[cellKey(r, 3)] = { raw: item.name, style: { border: true } };
    cells[cellKey(r, 4)] = { raw: item.category, style: { border: true } };
    cells[cellKey(r, 5)] = { raw: String(qty), style: { border: true, align: 'right', numberFormat: 'number' } };
    cells[cellKey(r, 6)] = { raw: String(item.price), style: { border: true, align: 'right', numberFormat: 'currency' } };
    cells[cellKey(r, 7)] = { raw: String(total), style: { border: true, align: 'right', numberFormat: 'currency' } };
  }

  // Structured Summary Template beside dataset (Cols J..K, i.e., col 9..10) so player sees it immediately
  cells[cellKey(0, 9)] = { raw: 'LAPORAN RINGKAS NOVEMBER', style: { bold: true, bgColor: '#0F172A', textColor: '#FFFFFF', border: true } };
  cells[cellKey(0, 10)] = { raw: 'NILAI / HASIL', style: { bold: true, bgColor: '#0F172A', textColor: '#FFFFFF', border: true, align: 'right' } };

  cells[cellKey(2, 9)] = { raw: 'Total Penjualan Keseluruhan', style: { bold: true, bgColor: '#F1F5F9', border: true } };
  cells[cellKey(2, 10)] = { raw: '', style: { bgColor: '#FEFCE8', border: true, bold: true, numberFormat: 'currency', align: 'right' } }; // K3

  cells[cellKey(3, 9)] = { raw: 'Rata-rata Nilai Transaksi', style: { bgColor: '#F8FAFC', border: true } };
  cells[cellKey(3, 10)] = { raw: '', style: { bgColor: '#FEFCE8', border: true, numberFormat: 'currency', align: 'right' } }; // K4

  cells[cellKey(5, 9)] = { raw: 'REKAP PER KATEGORI', style: { bold: true, bgColor: '#E2E8F0', border: true } };
  cells[cellKey(5, 10)] = { raw: 'TOTAL (Rp)', style: { bold: true, bgColor: '#E2E8F0', border: true, align: 'right' } };

  cells[cellKey(6, 9)] = { raw: 'Elektronik', style: { border: true } };
  cells[cellKey(6, 10)] = { raw: '', style: { bgColor: '#FEFCE8', border: true, numberFormat: 'currency', align: 'right' } }; // K7

  cells[cellKey(7, 9)] = { raw: 'Furnitur', style: { border: true } };
  cells[cellKey(7, 10)] = { raw: '', style: { bgColor: '#FEFCE8', border: true, numberFormat: 'currency', align: 'right' } }; // K8

  cells[cellKey(8, 9)] = { raw: 'ATK & Perlengkapan', style: { border: true } };
  cells[cellKey(8, 10)] = { raw: '', style: { bgColor: '#FEFCE8', border: true, numberFormat: 'currency', align: 'right' } }; // K9

  cells[cellKey(10, 9)] = { raw: 'Jumlah Transaksi Elektronik', style: { border: true, bold: true } };
  cells[cellKey(10, 10)] = { raw: '', style: { bgColor: '#FEFCE8', border: true, numberFormat: 'number', align: 'right' } }; // K11

  const sheet1: SheetData = {
    id: 'sheet_sales_nov',
    name: 'Data_Penjualan',
    cells,
    colWidths: { 0: 110, 1: 105, 2: 175, 3: 175, 4: 145, 5: 75, 6: 120, 7: 135, 8: 28, 9: 215, 10: 155 },
  };

  const sheet2: SheetData = {
    id: 'sheet_sales_info',
    name: 'Panduan_File',
    cells: {
      [cellKey(0, 0)]: { raw: 'INFORMASI DATASET PENJUALAN NOVEMBER', style: headerStyle('#0F172A', '#FFFFFF') },
      [cellKey(2, 0)]: { raw: 'Perusahaan: PT Maju Bersama' },
      [cellKey(3, 0)]: { raw: 'Periode: 01 - 28 November 2026' },
      [cellKey(4, 0)]: { raw: 'Total Baris Data: 150 transaksi (Baris 2 sampai Baris 151 pada sheet Data_Penjualan)' },
      [cellKey(5, 0)]: { raw: 'Kategori Produk: Elektronik, Furnitur, ATK & Perlengkapan' },
      [cellKey(6, 0)]: { raw: 'Catatan Manager: Isi kolom kuning (K3, K4, K7, K8, K9, K11) menggunakan formula Excel.' },
    },
    colWidths: { 0: 520 },
  };

  return {
    dataset: {
      id: 'ds_sales_nov',
      fileName: 'Data_Penjualan_November.xlsx',
      title: 'Rekap Transaksi Penjualan November',
      department: 'Administrasi & Penjualan',
      description: '150 baris transaksi penjualan B2B PT Maju Bersama periode November.',
      sheets: [sheet1, sheet2],
    },
    totals: {
      grandTotal,
      elektronik,
      furnitur,
      atk,
      countElektronik,
      avgTotal: grandTotal / rowCount,
    },
  };
}

function buildAttendanceDataset(): {
  dataset: DatasetDefinition;
  totals: { totalStaff: number; needReview: number; totalBonus: number; avgPresent: number };
} {
  const rng = createRng(998811);
  const firstNames = ['Adi', 'Bagus', 'Citra', 'Dewi', 'Eka', 'Fajar', 'Gita', 'Hendra', 'Indah', 'Joko', 'Kartika', 'Lukman'];
  const lastNames = ['Saputra', 'Wijaya', 'Lestari', 'Pratama', 'Rahayu', 'Hidayat', 'Kusuma', 'Santoso', 'Permata', 'Nugroho'];
  const depts = ['Administrasi', 'Keuangan', 'Penjualan', 'Gudang', 'Operasional'];

  const cells: Record<string, CellData> = {};
  ['ID Karyawan', 'Nama Karyawan', 'Departemen', 'Hari Hadir', 'Terlambat', 'Izin', 'Status Disiplin', 'Bonus Kehadiran'].forEach((h, c) => {
    cells[cellKey(0, c)] = { raw: h, style: headerStyle('#107C41', '#FFFFFF') };
  });

  const rows = 120;
  let needReview = 0;
  let totalBonus = 0;
  let presentSum = 0;

  for (let i = 0; i < rows; i++) {
    const r = i + 1;
    const empId = `EMP-${201 + i}`;
    const name = `${firstNames[Math.floor(rng() * firstNames.length)]} ${lastNames[Math.floor(rng() * lastNames.length)]}`;
    const dept = depts[i % depts.length];
    const late = Math.floor(rng() * 6); // 0..5
    const leave = Math.floor(rng() * 3); // 0..2
    const present = 22 - leave;
    presentSum += present;
    if (late > 2) needReview++;
    const bonus = late === 0 && present >= 21 ? 500000 : late <= 2 ? 250000 : 0;
    totalBonus += bonus;

    cells[cellKey(r, 0)] = { raw: empId, style: { border: true } };
    cells[cellKey(r, 1)] = { raw: name, style: { border: true } };
    cells[cellKey(r, 2)] = { raw: dept, style: { border: true } };
    cells[cellKey(r, 3)] = { raw: String(present), style: { border: true, align: 'right', numberFormat: 'number' } };
    cells[cellKey(r, 4)] = { raw: String(late), style: { border: true, align: 'right', numberFormat: 'number' } };
    cells[cellKey(r, 5)] = { raw: String(leave), style: { border: true, align: 'right', numberFormat: 'number' } };
    cells[cellKey(r, 6)] = { raw: i < 2 ? '' : late > 2 ? 'Perlu Pembinaan' : 'Baik', style: { border: true, bgColor: i < 2 ? '#FEFCE8' : undefined } };
    cells[cellKey(r, 7)] = { raw: String(bonus), style: { border: true, align: 'right', numberFormat: 'currency' } };
  }

  // Summary block J..K
  cells[cellKey(0, 9)] = { raw: 'REKAP ABSENSI HRD', style: headerStyle('#0F172A', '#FFFFFF') };
  cells[cellKey(0, 10)] = { raw: 'HASIL', style: headerStyle('#0F172A', '#FFFFFF') };

  cells[cellKey(2, 9)] = { raw: 'Total Karyawan (COUNTA)', style: { border: true } };
  cells[cellKey(2, 10)] = { raw: '', style: { border: true, bgColor: '#FEFCE8', align: 'right', numberFormat: 'number' } }; // K3

  cells[cellKey(3, 9)] = { raw: 'Karyawan Terlambat > 2x (COUNTIF)', style: { border: true } };
  cells[cellKey(3, 10)] = { raw: '', style: { border: true, bgColor: '#FEFCE8', align: 'right', numberFormat: 'number' } }; // K4

  cells[cellKey(4, 9)] = { raw: 'Total Anggaran Bonus (SUM)', style: { border: true } };
  cells[cellKey(4, 10)] = { raw: '', style: { border: true, bgColor: '#FEFCE8', align: 'right', numberFormat: 'currency' } }; // K5

  cells[cellKey(5, 9)] = { raw: 'Rata-rata Hari Hadir (AVERAGE)', style: { border: true } };
  cells[cellKey(5, 10)] = { raw: '', style: { border: true, bgColor: '#FEFCE8', align: 'right', numberFormat: 'number' } }; // K6

  return {
    dataset: {
      id: 'ds_attendance_nov',
      fileName: 'Data_Absensi_Karyawan_Nov.xlsx',
      title: 'Rekap Absensi Karyawan November',
      department: 'HRD',
      description: '120 baris absensi karyawan, keterlambatan, dan kelayakan bonus kehadiran.',
      sheets: [{
        id: 'sheet_absensi',
        name: 'Absensi_Nov',
        cells,
        colWidths: { 0: 100, 1: 165, 2: 120, 3: 90, 4: 90, 5: 70, 6: 135, 7: 135, 8: 28, 9: 225, 10: 145 },
      }],
    },
    totals: {
      totalStaff: rows,
      needReview,
      totalBonus,
      avgPresent: presentSum / rows,
    },
  };
}

function buildCleaningDataset(): DatasetDefinition {
  const dirtyRows = [
    ['  Budi Santoso  ', 'JKT-2026-001', '  budi@nusantara.co.id '],
    [' Sari   Wulandari', 'BDG-2026-002', 'sari.w@cahaya.id  '],
    ['  Andri Wijaya ', 'SBY-2026-003', ' andri@mitra.com'],
    ['Dewi Lestari   ', 'JKT-2026-004', '  dewi@karya.co.id  '],
    ['  Rizky Pratama', 'SMG-2026-005', 'rizky@berkah.id '],
  ];
  const cells: Record<string, CellData> = {};
  ['Nama Kotor', 'Kode Pelanggan', 'Email Kotor', 'Nama Bersih (TRIM)', 'Kode Kota (LEFT)', 'Panjang Kode (LEN)'].forEach((h, c) => {
    cells[cellKey(0, c)] = { raw: h, style: headerStyle('#107C41', '#FFFFFF') };
  });

  for (let i = 0; i < 80; i++) {
    const r = i + 1;
    const base = dirtyRows[i % dirtyRows.length];
    const code = `${base[1].slice(0, 8)}-${String(i + 1).padStart(3, '0')}`;
    cells[cellKey(r, 0)] = { raw: base[0], style: { border: true } };
    cells[cellKey(r, 1)] = { raw: code, style: { border: true } };
    cells[cellKey(r, 2)] = { raw: base[2], style: { border: true } };
    cells[cellKey(r, 3)] = { raw: i < 3 ? '' : base[0].trim(), style: { border: true, bgColor: i < 3 ? '#FEFCE8' : undefined } };
    cells[cellKey(r, 4)] = { raw: i < 3 ? '' : code.slice(0, 3), style: { border: true, bgColor: i < 3 ? '#FEFCE8' : undefined } };
    cells[cellKey(r, 5)] = { raw: i < 3 ? '' : String(code.length), style: { border: true, bgColor: i < 3 ? '#FEFCE8' : undefined, align: 'right' } };
  }

  return {
    id: 'ds_customer_clean',
    fileName: 'Database_Pelanggan_Kotor.xlsx',
    title: 'Pembersihan Database Pelanggan',
    department: 'Operasional Data',
    description: '80 data pelanggan dengan spasi berlebih dan kode wilayah yang perlu diekstrak.',
    sheets: [{
      id: 'sheet_clean',
      name: 'Pelanggan',
      cells,
      colWidths: { 0: 165, 1: 145, 2: 185, 3: 165, 4: 135, 5: 135 },
    }],
  };
}

function buildPayrollDataset(): {
  dataset: DatasetDefinition;
  totals: { row2Allowance: number; row3Allowance: number; totalPayroll: number };
} {
  const cells: Record<string, CellData> = {};
  ['ID', 'Nama Pegawai', 'Golongan', 'Gaji Pokok', 'Tunjangan (VLOOKUP)', 'Total Gaji (SUM)'].forEach((h, c) => {
    cells[cellKey(0, c)] = { raw: h, style: headerStyle('#107C41', '#FFFFFF') };
  });

  const grades = [
    { code: 'G1', base: 4500000, allowance: 750000 },
    { code: 'G2', base: 6000000, allowance: 1200000 },
    { code: 'G3', base: 8500000, allowance: 2000000 },
  ];

  const names = ['Arif Rahman', 'Bella Kartika', 'Cahyo Utomo', 'Dina Permata', 'Erwin Susanto', 'Farah Nabila'];
  let totalPayroll = 0;

  for (let i = 0; i < 60; i++) {
    const r = i + 1;
    const g = grades[i % grades.length];
    totalPayroll += g.base + g.allowance;
    cells[cellKey(r, 0)] = { raw: `PEG-${101 + i}`, style: { border: true } };
    cells[cellKey(r, 1)] = { raw: `${names[i % names.length]} ${Math.floor(i / 6) + 1}`, style: { border: true } };
    cells[cellKey(r, 2)] = { raw: g.code, style: { border: true, align: 'center' } };
    cells[cellKey(r, 3)] = { raw: String(g.base), style: { border: true, align: 'right', numberFormat: 'currency' } };
    cells[cellKey(r, 4)] = { raw: i < 2 ? '' : String(g.allowance), style: { border: true, align: 'right', numberFormat: 'currency', bgColor: i < 2 ? '#FEFCE8' : undefined } };
    cells[cellKey(r, 5)] = { raw: i < 2 ? '' : String(g.base + g.allowance), style: { border: true, align: 'right', numberFormat: 'currency', bgColor: i < 2 ? '#FEFCE8' : undefined } };
  }

  // Reference table on same sheet H..I (cols 7..8) for easy VLOOKUP
  cells[cellKey(0, 7)] = { raw: 'Golongan', style: headerStyle('#0F172A', '#FFFFFF') };
  cells[cellKey(0, 8)] = { raw: 'Tunjangan', style: headerStyle('#0F172A', '#FFFFFF') };
  grades.forEach((g, idx) => {
    cells[cellKey(idx + 1, 7)] = { raw: g.code, style: { border: true, align: 'center' } };
    cells[cellKey(idx + 1, 8)] = { raw: String(g.allowance), style: { border: true, align: 'right', numberFormat: 'currency' } };
  });

  cells[cellKey(5, 7)] = { raw: 'Total Penggajian', style: { bold: true, border: true, bgColor: '#F1F5F9' } };
  cells[cellKey(5, 8)] = { raw: '', style: { bold: true, border: true, bgColor: '#FEFCE8', align: 'right', numberFormat: 'currency' } }; // I6

  return {
    dataset: {
      id: 'ds_payroll',
      fileName: 'Laporan_Gaji_PT_Maju_Bersama.xlsx',
      title: 'Perhitungan Penggajian Karyawan',
      department: 'Finance',
      description: '60 data gaji karyawan dengan tabel referensi tunjangan per golongan.',
      sheets: [{
        id: 'sheet_payroll',
        name: 'Penggajian',
        cells,
        colWidths: { 0: 85, 1: 160, 2: 85, 3: 125, 4: 155, 5: 145, 6: 25, 7: 130, 8: 135 },
      }],
    },
    totals: {
      row2Allowance: grades[0].allowance,
      row3Allowance: grades[1].allowance,
      totalPayroll,
    },
  };
}

export function createSeedDatabase(): AppDatabase {
  const sales = buildSalesNovemberDataset();
  const attendance = buildAttendanceDataset();
  const cleaning = buildCleaningDataset();
  const payroll = buildPayrollDataset();

  const companies: Company[] = [
    {
      id: 'comp_maju',
      name: 'PT Maju Bersama',
      industry: 'Distribusi Perlengkapan Kantor & Teknologi B2B',
      location: 'Jakarta Selatan',
      description: 'Perusahaan nasional penyedia solusi perkantoran dan perangkat bisnis.',
    },
  ];

  const departments: Department[] = [
    { id: 'dept_admin', companyId: 'comp_maju', name: 'Administrasi', headNpcId: 'npc_rina', description: 'Pengelolaan transaksi, arsip, dan administrasi harian.' },
    { id: 'dept_sales', companyId: 'comp_maju', name: 'Penjualan & Operasional', headNpcId: 'npc_andi', description: 'Monitoring penjualan B2B dan target bulanan.' },
    { id: 'dept_finance', companyId: 'comp_maju', name: 'Keuangan (Finance)', headNpcId: 'npc_siska', description: 'Penggajian, arus kas, dan laporan pajak.' },
    { id: 'dept_hrd', companyId: 'comp_maju', name: 'Human Resources (HRD)', headNpcId: 'npc_dimas', description: 'Rekrutmen, absensi, dan pengembangan karier.' },
  ];

  const npcs: NPC[] = [
    {
      id: 'npc_andi',
      name: 'Pak Andi',
      role: 'Manager Operasional',
      departmentId: 'dept_sales',
      avatarUrl: '/src/assets/images/avatar_manager_andi_1797915865145.jpg',
      initials: 'PA',
      accentColor: '#1E3A8A',
      personality: 'Tegas, profesional, berorientasi hasil, namun menghargai kerja teliti.',
      greetingHint: 'Pastikan total dan rekap per kategori menggunakan rumus SUM dan SUMIF agar dinamis.',
    },
    {
      id: 'npc_rina',
      name: 'Bu Rina',
      role: 'Supervisor Administrasi',
      departmentId: 'dept_admin',
      avatarUrl: '/src/assets/images/avatar_supervisor_rina_1797915870048.jpg',
      initials: 'BR',
      accentColor: '#0F766E',
      personality: 'Ramah, membimbing karyawan baru dengan sabar, suka kerapian format angka.',
      greetingHint: 'Kalau bingung cara menulis SUMIF, klik tab Hint 1 dan 2 di panel kanan Simulator Excel ya!',
    },
    {
      id: 'npc_dimas',
      name: 'Dimas',
      role: 'HRD Specialist',
      departmentId: 'dept_hrd',
      avatarUrl: '/src/assets/images/avatar_hrd_dimas_1797915871686.jpg',
      initials: 'DM',
      accentColor: '#047857',
      personality: 'Energik, suportif, mengurus onboarding dan promosi jabatan.',
      greetingHint: 'Setiap tugas yang selesai tepat waktu akan menambah XP dan peluang naik jabatan!',
    },
    {
      id: 'npc_budi',
      name: 'Budi',
      role: 'Senior Staff Admin',
      departmentId: 'dept_admin',
      initials: 'BD',
      accentColor: '#B45309',
      personality: 'Santai, praktis, sering berbagi trik shortcut Excel.',
      greetingHint: 'Tips cepat: pakai tombol Σ AutoSum di ribbon untuk menjumlahkan range dengan cepat.',
    },
    {
      id: 'npc_siska',
      name: 'Siska',
      role: 'Finance Staff',
      departmentId: 'dept_finance',
      initials: 'SK',
      accentColor: '#7C3AED',
      personality: 'Teliti dengan angka rupiah, menyukai format mata uang yang konsisten.',
      greetingHint: 'Jangan lupa format sel hasil menjadi Rupiah agar laporan enak dibaca Pak Andi.',
    },
  ];

  const chatGroups: ChatGroup[] = [
    {
      id: 'grp_general',
      name: 'PT Maju Bersama — General Office',
      type: 'group',
      description: 'Grup koordinasi harian seluruh divisi PT Maju Bersama',
      memberIds: ['npc_andi', 'npc_rina', 'npc_budi', 'npc_siska', 'npc_dimas', 'player'],
      initials: 'MB',
      unreadCount: 2,
    },
    {
      id: 'dm_dimas',
      name: 'Dimas (HRD)',
      type: 'dm',
      description: 'HRD Specialist · Onboarding & Karier',
      memberIds: ['npc_dimas', 'player'],
      avatarUrl: '/src/assets/images/avatar_hrd_dimas_1797915871686.jpg',
      initials: 'DM',
      unreadCount: 1,
    },
    {
      id: 'dm_andi',
      name: 'Pak Andi (Manager)',
      type: 'dm',
      description: 'Manager Operasional · Penugasan & Review',
      memberIds: ['npc_andi', 'player'],
      avatarUrl: '/src/assets/images/avatar_manager_andi_1797915865145.jpg',
      initials: 'PA',
      unreadCount: 0,
    },
    {
      id: 'dm_rina',
      name: 'Bu Rina (Supervisor)',
      type: 'dm',
      description: 'Supervisor Administrasi · Bimbingan Harian',
      memberIds: ['npc_rina', 'player'],
      avatarUrl: '/src/assets/images/avatar_supervisor_rina_1797915870048.jpg',
      initials: 'BR',
      unreadCount: 1,
    },
    {
      id: 'grp_admin',
      name: 'Tim Administrasi & Data',
      type: 'group',
      description: 'Diskusi teknis spreadsheet & laporan administrasi',
      memberIds: ['npc_rina', 'npc_budi', 'player'],
      initials: 'AD',
      unreadCount: 0,
    },
  ];

  const messages: ChatMessage[] = [
    {
      id: 'msg_1',
      groupId: 'dm_dimas',
      senderId: 'npc_dimas',
      senderName: 'Dimas (HRD)',
      text: 'Selamat datang di PT Maju Bersama! Selamat bergabung dengan tim administrasi sebagai Junior Admin. Kamu sudah saya masukkan ke grup kantor utama.',
      timestamp: '08:30',
    },
    {
      id: 'msg_2',
      groupId: 'dm_dimas',
      senderId: 'npc_dimas',
      senderName: 'Dimas (HRD)',
      text: 'Cek grup "PT Maju Bersama — General Office" ya, Pak Andi baru saja membagikan pekerjaan pertamamu hari ini. Semangat hari pertama!',
      timestamp: '08:31',
    },
    {
      id: 'msg_3',
      groupId: 'grp_general',
      senderId: 'npc_andi',
      senderName: 'Pak Andi',
      text: 'Selamat pagi semuanya.',
      timestamp: '08:45',
    },
    {
      id: 'msg_4',
      groupId: 'grp_general',
      senderId: 'npc_rina',
      senderName: 'Bu Rina',
      text: 'Pagi Pak Andi! Tim administrasi sudah siap.',
      timestamp: '08:46',
    },
    {
      id: 'msg_5',
      groupId: 'grp_general',
      senderId: 'npc_andi',
      senderName: 'Pak Andi',
      text: 'Hari ini kita ada pekerjaan penting. Saya membutuhkan rekap penjualan bulan November untuk rapat sore nanti.',
      timestamp: '08:47',
    },
    {
      id: 'msg_6',
      groupId: 'grp_general',
      senderId: 'npc_andi',
      senderName: 'Pak Andi',
      text: 'Datanya sudah saya kirim (150 baris transaksi). Tolong hitung total penjualan, rata-rata transaksi, dan buat rekap berdasarkan masing-masing kategori produk. Deadline pukul 15.00 ya.',
      timestamp: '08:48',
      attachment: {
        type: 'task',
        taskId: 'task_nov_sales',
        fileName: 'Data_Penjualan_November.xlsx',
        subtitle: 'Tugas Baru · SUM, SUMIF, COUNTIF, AVERAGE · +150 XP',
      },
    },
    {
      id: 'msg_7',
      groupId: 'grp_general',
      senderId: 'npc_siska',
      senderName: 'Siska',
      text: 'Siap Pak! Nanti setelah direkap, tim Finance ikut review angkanya.',
      timestamp: '08:49',
    },
    {
      id: 'msg_8',
      groupId: 'grp_general',
      senderId: 'npc_budi',
      senderName: 'Budi',
      text: 'Semangat ya rekan baru! Jangan lupa pakai rumus SUMIF untuk pisahkan Elektronik, Furnitur, dan ATK.',
      timestamp: '08:50',
    },
    {
      id: 'msg_9',
      groupId: 'dm_rina',
      senderId: 'npc_rina',
      senderName: 'Bu Rina',
      text: 'Halo! Untuk tugas pertama dari Pak Andi, buka saja file Data_Penjualan_November.xlsx di Simulator Excel. Semua kotak kuning di sebelah kanan (K3, K4, K7–K9, K11) perlu diisi rumus ya. Kabari saya kalau butuh tips!',
      timestamp: '08:52',
    },
    {
      id: 'msg_10',
      groupId: 'grp_admin',
      senderId: 'npc_budi',
      senderName: 'Budi',
      text: 'Catatan kecil: di Excel kita range Total Penjualan ada di kolom H (H2:H151) dan kolom Kategori ada di E (E2:E151).',
      timestamp: '08:55',
    },
  ];

  const tasks: TaskDefinition[] = [
    {
      id: 'task_nov_sales',
      order: 1,
      title: 'Rekap Data Penjualan November',
      description:
        'Hari pertama menjadi karyawan PT Maju Bersama! Kamu menerima database transaksi penjualan sebanyak 150 baris. Pak Andi meminta kamu menghitung total penjualan, rata-rata transaksi, dan merekap penjualan berdasarkan masing-masing kategori produk.',
      department: 'Administrasi & Penjualan',
      difficulty: 'Pemula',
      senderNpcId: 'npc_andi',
      triggerGroupId: 'grp_general',
      deadlineLabel: 'Hari Ini, 15:00 WIB',
      datasetId: 'ds_sales_nov',
      skills: ['SUM', 'AVERAGE', 'SUMIF', 'COUNTIF', 'Sort & Format'],
      instructions: [
        'Periksa 150 baris transaksi di sheet Data_Penjualan (baris 2 sampai 151).',
        'Di sel K3 (Total Penjualan Keseluruhan), hitung jumlah kolom H menggunakan =SUM(H2:H151).',
        'Di sel K4 (Rata-rata Nilai Transaksi), hitung rata-rata kolom H dengan =AVERAGE(H2:H151).',
        'Di sel K7, K8, K9, hitung total penjualan per kategori (Elektronik, Furnitur, ATK & Perlengkapan) menggunakan =SUMIF(E2:E151, "Elektronik", H2:H151) dan seterusnya.',
        'Di sel K11, hitung banyaknya transaksi kategori Elektronik dengan =COUNTIF(E2:E151, "Elektronik").',
        'Rapikan format angka Rupiah bila diperlukan, lalu klik "Periksa & Kirim Tugas".',
      ],
      hints: {
        hint1Concept:
          'Gunakan SUM untuk menjumlahkan semua angka, AVERAGE untuk rata-rata, dan SUMIF(range_kriteria, kriteria, range_jumlah) untuk menjumlahkan berdasarkan kategori tertentu.',
        hint2Steps: [
          'Klik sel K3 lalu ketik rumus penjumlahan kolom H dari baris 2 hingga 151.',
          'Klik sel K7 dan gunakan SUMIF dengan range kategori E2:E151, kriteria "Elektronik" (atau referensi sel J7), dan sum_range H2:H151.',
          'Ulangi pola yang sama untuk K8 ("Furnitur") dan K9 ("ATK & Perlengkapan"), serta COUNTIF di K11.',
        ],
        hint3FormulaExample:
          'K3: =SUM(H2:H151) | K4: =AVERAGE(H2:H151) | K7: =SUMIF(E2:E151, "Elektronik", H2:H151) | K11: =COUNTIF(E2:E151, "Elektronik")',
      },
      criteria: [
        {
          id: 'c_total_sales',
          label: 'Total Penjualan Keseluruhan (K3)',
          sheetName: 'Data_Penjualan',
          cellAddress: 'K3',
          expectedType: 'number',
          expectedValue: sales.totals.grandTotal,
          requiredFormulaKeywords: ['SUM'],
          requireFormatted: true,
          points: 25,
        },
        {
          id: 'c_avg_sales',
          label: 'Rata-rata Transaksi (K4)',
          sheetName: 'Data_Penjualan',
          cellAddress: 'K4',
          expectedType: 'number',
          expectedValue: sales.totals.avgTotal,
          tolerance: 1,
          requiredFormulaKeywords: ['AVERAGE'],
          points: 15,
        },
        {
          id: 'c_sumif_elek',
          label: 'Penjualan Elektronik (K7)',
          sheetName: 'Data_Penjualan',
          cellAddress: 'K7',
          expectedType: 'number',
          expectedValue: sales.totals.elektronik,
          requiredFormulaKeywords: ['SUMIF'],
          points: 20,
        },
        {
          id: 'c_sumif_furn',
          label: 'Penjualan Furnitur (K8)',
          sheetName: 'Data_Penjualan',
          cellAddress: 'K8',
          expectedType: 'number',
          expectedValue: sales.totals.furnitur,
          requiredFormulaKeywords: ['SUMIF'],
          points: 15,
        },
        {
          id: 'c_sumif_atk',
          label: 'Penjualan ATK & Perlengkapan (K9)',
          sheetName: 'Data_Penjualan',
          cellAddress: 'K9',
          expectedType: 'number',
          expectedValue: sales.totals.atk,
          requiredFormulaKeywords: ['SUMIF'],
          points: 15,
        },
        {
          id: 'c_countif_elek',
          label: 'Jumlah Transaksi Elektronik (K11)',
          sheetName: 'Data_Penjualan',
          cellAddress: 'K11',
          expectedType: 'number',
          expectedValue: sales.totals.countElektronik,
          requiredFormulaKeywords: ['COUNTIF'],
          points: 10,
        },
      ],
      xpReward: 150,
      salaryReward: 750000,
      reputationReward: 10,
      unlocksTaskId: 'task_hr_attendance',
      completionNpcMessage:
        'Kerja cepat dan akurat! Rekap penjualan November sudah saya terima dan angkanya cocok untuk rapat sore ini. Selanjutnya saya sudah menugaskan rekap absensi HRD untuk kamu kerjakan.',
      isActive: true,
    },
    {
      id: 'task_hr_attendance',
      order: 2,
      title: 'Audit Rekap Absensi Karyawan HRD',
      description:
        'Dimas (HRD) meminta bantuanmu menganalisis 120 data absensi karyawan: menentukan status kedisiplinan dengan IF, menghitung jumlah karyawan yang perlu pembinaan, serta total anggaran bonus kehadiran.',
      department: 'HRD',
      difficulty: 'Menengah',
      senderNpcId: 'npc_dimas',
      triggerGroupId: 'dm_dimas',
      deadlineLabel: 'Besok, 14:00 WIB',
      datasetId: 'ds_attendance_nov',
      skills: ['IF', 'COUNTA', 'COUNTIF', 'SUM', 'AVERAGE'],
      instructions: [
        'Buka sheet Absensi_Nov dan lengkapi kolom Status Disiplin pada sel G2 dan G3 menggunakan rumus IF (jika Terlambat E2 > 2 maka "Perlu Pembinaan", selain itu "Baik").',
        'Di sel K3, hitung total karyawan (kolom A dari A2:A121) menggunakan COUNTA.',
        'Di sel K4, hitung jumlah karyawan yang terlambat > 2 kali menggunakan =COUNTIF(E2:E121, ">2").',
        'Di sel K5, hitung total anggaran bonus kehadiran pada kolom H menggunakan SUM.',
        'Di sel K6, hitung rata-rata hari hadir pada kolom D menggunakan AVERAGE.',
      ],
      hints: {
        hint1Concept:
          'Fungsi IF mengecek kondisi logika: =IF(kondisi, nilai_jika_benar, nilai_jika_salah). Sedangkan COUNTIF mendukung operator seperti ">2".',
        hint2Steps: [
          'Pada sel G2 ketik =IF(E2>2, "Perlu Pembinaan", "Baik") dan lakukan hal yang sama untuk G3.',
          'Pada K3 gunakan =COUNTA(A2:A121) untuk menghitung baris teks ID Karyawan.',
          'Pada K4 gunakan =COUNTIF(E2:E121, ">2"), K5 dengan =SUM(H2:H121), dan K6 dengan =AVERAGE(D2:D121).',
        ],
        hint3FormulaExample: 'G2: =IF(E2>2, "Perlu Pembinaan", "Baik") | K4: =COUNTIF(E2:E121, ">2")',
      },
      criteria: [
        {
          id: 'c_att_g2',
          label: 'Status Disiplin Baris 2 (G2)',
          sheetName: 'Absensi_Nov',
          cellAddress: 'G2',
          expectedType: 'nonEmpty',
          requiredFormulaKeywords: ['IF'],
          points: 20,
        },
        {
          id: 'c_att_k3',
          label: 'Total Karyawan (K3)',
          sheetName: 'Absensi_Nov',
          cellAddress: 'K3',
          expectedType: 'number',
          expectedValue: attendance.totals.totalStaff,
          requiredFormulaKeywords: ['COUNTA'],
          points: 20,
        },
        {
          id: 'c_att_k4',
          label: 'Terlambat > 2x (K4)',
          sheetName: 'Absensi_Nov',
          cellAddress: 'K4',
          expectedType: 'number',
          expectedValue: attendance.totals.needReview,
          requiredFormulaKeywords: ['COUNTIF'],
          points: 25,
        },
        {
          id: 'c_att_k5',
          label: 'Total Bonus Kehadiran (K5)',
          sheetName: 'Absensi_Nov',
          cellAddress: 'K5',
          expectedType: 'number',
          expectedValue: attendance.totals.totalBonus,
          requiredFormulaKeywords: ['SUM'],
          points: 20,
        },
        {
          id: 'c_att_k6',
          label: 'Rata-rata Hari Hadir (K6)',
          sheetName: 'Absensi_Nov',
          cellAddress: 'K6',
          expectedType: 'number',
          expectedValue: attendance.totals.avgPresent,
          tolerance: 0.5,
          requiredFormulaKeywords: ['AVERAGE'],
          points: 15,
        },
      ],
      xpReward: 220,
      salaryReward: 1000000,
      reputationReward: 12,
      unlocksTaskId: 'task_clean_db',
      completionNpcMessage:
        'Mantap! Data absensi dari HRD sudah rapi dan akurat. Kemampuan analisis spreadsheet kamu meningkat pesat.',
      isActive: true,
    },
    {
      id: 'task_clean_db',
      order: 3,
      title: 'Pembersihan Database Pelanggan',
      description:
        'Database pelanggan dari cabang memiliki spasi acak dan kode wilayah yang tergabung. Bersihkan 3 baris teratas menggunakan TRIM, ekstrak kode kota dengan LEFT, dan cek panjang karakter dengan LEN.',
      department: 'Operasional Data',
      difficulty: 'Menengah',
      senderNpcId: 'npc_rina',
      triggerGroupId: 'dm_rina',
      deadlineLabel: 'Minggu Ini',
      datasetId: 'ds_customer_clean',
      skills: ['TRIM', 'LEFT', 'LEN'],
      instructions: [
        'Pada sel D2, D3, dan D4, bersihkan nama pelanggan di kolom A menggunakan fungsi TRIM.',
        'Pada sel E2, E3, dan E4, ambil 3 huruf kode kota dari kolom B menggunakan LEFT(..., 3).',
        'Pada sel F2, hitung panjang karakter kode di B2 menggunakan LEN(B2).',
      ],
      hints: {
        hint1Concept: 'TRIM menghapus spasi berlebih di awal/akhir/tengah teks. LEFT(teks, jumlah) mengambil huruf dari kiri.',
        hint2Steps: [
          'Isi D2 dengan =TRIM(A2), lalu D3 dan D4.',
          'Isi E2 dengan =LEFT(B2, 3), lalu E3 dan E4.',
          'Isi F2 dengan =LEN(B2).',
        ],
        hint3FormulaExample: 'D2: =TRIM(A2) | E2: =LEFT(B2, 3) | F2: =LEN(B2)',
      },
      criteria: [
        {
          id: 'c_cl_d2',
          label: 'Nama Bersih D2',
          sheetName: 'Pelanggan',
          cellAddress: 'D2',
          expectedType: 'text',
          expectedValue: 'Budi Santoso',
          requiredFormulaKeywords: ['TRIM'],
          points: 25,
        },
        {
          id: 'c_cl_d3',
          label: 'Nama Bersih D3',
          sheetName: 'Pelanggan',
          cellAddress: 'D3',
          expectedType: 'text',
          expectedValue: 'Sari Wulandari',
          requiredFormulaKeywords: ['TRIM'],
          points: 20,
        },
        {
          id: 'c_cl_e2',
          label: 'Kode Kota E2',
          sheetName: 'Pelanggan',
          cellAddress: 'E2',
          expectedType: 'text',
          expectedValue: 'JKT',
          requiredFormulaKeywords: ['LEFT'],
          points: 25,
        },
        {
          id: 'c_cl_e3',
          label: 'Kode Kota E3',
          sheetName: 'Pelanggan',
          cellAddress: 'E3',
          expectedType: 'text',
          expectedValue: 'BDG',
          requiredFormulaKeywords: ['LEFT'],
          points: 15,
        },
        {
          id: 'c_cl_f2',
          label: 'Panjang Kode F2',
          sheetName: 'Pelanggan',
          cellAddress: 'F2',
          expectedType: 'number',
          expectedValue: 12,
          requiredFormulaKeywords: ['LEN'],
          points: 15,
        },
      ],
      xpReward: 260,
      salaryReward: 1250000,
      reputationReward: 12,
      unlocksTaskId: 'task_payroll_vlookup',
      completionNpcMessage:
        'Database pelanggan sekarang bersih dan terstandar! Tim Finance butuh bantuanmu untuk penggajian berikutnya.',
      isActive: true,
    },
    {
      id: 'task_payroll_vlookup',
      order: 4,
      title: 'Perhitungan Penggajian (VLOOKUP / XLOOKUP)',
      description:
        'Siska (Finance) membutuhkan bantuan mengisi tunjangan karyawan berdasarkan tabel golongan H2:I4 menggunakan VLOOKUP atau XLOOKUP serta menjumlahkan total penggajian perusahaan.',
      department: 'Finance',
      difficulty: 'Mahir',
      senderNpcId: 'npc_siska',
      triggerGroupId: 'grp_general',
      deadlineLabel: 'Jumat, 17:00 WIB',
      datasetId: 'ds_payroll',
      skills: ['VLOOKUP', 'XLOOKUP', 'SUM'],
      instructions: [
        'Pada E2 dan E3, ambil nilai tunjangan berdasarkan Golongan (C2/C3) dari tabel H2:I4 menggunakan VLOOKUP atau XLOOKUP.',
        'Pada F2 dan F3, hitung Total Gaji (Gaji Pokok + Tunjangan) dengan =SUM(D2:E2).',
        'Pada I6, hitung total seluruh penggajian kolom F menggunakan =SUM(F2:F61).',
      ],
      hints: {
        hint1Concept: 'VLOOKUP(nilai_cari, tabel_ref, indeks_kolom, FALSE) mencari kecocokan persis pada kolom pertama tabel referensi.',
        hint2Steps: [
          'Di E2 ketik =VLOOKUP(C2, $H$2:$I$4, 2, FALSE) atau =XLOOKUP(C2, $H$2:$H$4, $I$2:$I$4).',
          'Di F2 ketik =SUM(D2:E2), ulangi untuk E3 dan F3.',
          'Di I6 ketik =SUM(F2:F61).',
        ],
        hint3FormulaExample: 'E2: =VLOOKUP(C2, $H$2:$I$4, 2, FALSE) | F2: =SUM(D2:E2) | I6: =SUM(F2:F61)',
      },
      criteria: [
        {
          id: 'c_pay_e2',
          label: 'Tunjangan Baris 2 (E2)',
          sheetName: 'Penggajian',
          cellAddress: 'E2',
          expectedType: 'number',
          expectedValue: payroll.totals.row2Allowance,
          requiredFormulaKeywords: ['LOOKUP'],
          points: 25,
        },
        {
          id: 'c_pay_e3',
          label: 'Tunjangan Baris 3 (E3)',
          sheetName: 'Penggajian',
          cellAddress: 'E3',
          expectedType: 'number',
          expectedValue: payroll.totals.row3Allowance,
          requiredFormulaKeywords: ['LOOKUP'],
          points: 25,
        },
        {
          id: 'c_pay_f2',
          label: 'Total Gaji Baris 2 (F2)',
          sheetName: 'Penggajian',
          cellAddress: 'F2',
          expectedType: 'number',
          expectedValue: 5250000,
          requiredFormulaKeywords: ['SUM'],
          points: 25,
        },
        {
          id: 'c_pay_i6',
          label: 'Total Penggajian (I6)',
          sheetName: 'Penggajian',
          cellAddress: 'I6',
          expectedType: 'number',
          expectedValue: payroll.totals.totalPayroll,
          requiredFormulaKeywords: ['SUM'],
          points: 25,
        },
      ],
      xpReward: 350,
      salaryReward: 1800000,
      reputationReward: 15,
      completionNpcMessage:
        'Luar biasa! Perhitungan payroll selesai tanpa selisih. Kamu siap melangkah ke posisi Analis!',
      isActive: true,
    },
  ];

  const lessons: LessonLevel[] = [
    {
      id: 'lvl_1',
      levelNumber: 1,
      title: 'Excel Fundamentals',
      subtitle: 'Mengenal worksheet, sel, range, format angka, SUM & AVERAGE',
      isEnabled: true,
      xpReward: 60,
      topics: [
        {
          id: 'top_1_sum',
          title: 'Penjumlahan Cepat dengan SUM & AVERAGE',
          summary: 'Fungsi SUM menjumlahkan rentang sel angka, sedangkan AVERAGE menghitung nilai rata-rata secara otomatis.',
          syntax: '=SUM(sel_awal:sel_akhir) · =AVERAGE(sel_awal:sel_akhir)',
          exampleFormula: '=SUM(B2:B5)',
          exampleExplanation: 'Menjumlahkan seluruh angka dari sel B2 hingga B5.',
          practicePrompt: 'Hitung total nilai penjualan B2 sampai B4 pada sel B5 menggunakan rumus SUM!',
          practiceInitialGrid: { A1: 'Bulan', B1: 'Omzet', A2: 'Jan', B2: '1500000', A3: 'Feb', B3: '2000000', A4: 'Mar', B4: '2500000', A5: 'Total', B5: '' },
          practiceTargetCell: 'B5',
          practiceExpectedValue: 6000000,
          practiceRequiredFormula: 'SUM',
        },
      ],
    },
    {
      id: 'lvl_2',
      levelNumber: 2,
      title: 'Data Entry & Navigasi',
      subtitle: 'Input data massal, copy-paste, autofill, sort, filter, Find & Replace',
      isEnabled: true,
      xpReward: 75,
      topics: [
        {
          id: 'top_2_count',
          title: 'Menghitung Banyak Data dengan COUNT & COUNTA',
          summary: 'COUNT menghitung jumlah sel berisi angka, sementara COUNTA menghitung semua sel yang tidak kosong (termasuk teks).',
          syntax: '=COUNT(range) · =COUNTA(range)',
          exampleFormula: '=COUNTA(A2:A10)',
          exampleExplanation: 'Menghitung berapa banyak baris data pelanggan yang terisi di kolom A.',
          practicePrompt: 'Hitung jumlah item terisi pada A2:A4 di sel B5 dengan rumus COUNTA.',
          practiceInitialGrid: { A1: 'Produk', A2: 'Laptop', A3: 'Monitor', A4: 'Printer', A5: 'Jumlah Item', B5: '' },
          practiceTargetCell: 'B5',
          practiceExpectedValue: 3,
          practiceRequiredFormula: 'COUNTA',
        },
      ],
    },
    {
      id: 'lvl_3',
      levelNumber: 3,
      title: 'Formula Master',
      subtitle: 'Logika IF, SUMIF, COUNTIF, SUMIFS, COUNTIFS & IFERROR',
      isEnabled: true,
      xpReward: 100,
      topics: [
        {
          id: 'top_3_sumif',
          title: 'Rekap Bersyarat dengan SUMIF & COUNTIF',
          summary: 'SUMIF menjumlahkan angka hanya jika memenuhi kriteria tertentu, sangat penting untuk laporan per kategori.',
          syntax: '=SUMIF(range_kriteria, "kriteria", range_jumlah)',
          exampleFormula: '=SUMIF(A2:A10, "Elektronik", B2:B10)',
          exampleExplanation: 'Menjumlahkan omzet di kolom B khusus baris yang kategorinya Elektronik.',
          practicePrompt: 'Hitung total penjualan kategori "ATK" pada sel B5 menggunakan SUMIF!',
          practiceInitialGrid: { A1: 'Kategori', B1: 'Total', A2: 'ATK', B2: '300000', A3: 'Furnitur', B3: '1200000', A4: 'ATK', B4: '450000', A5: 'Total ATK', B5: '' },
          practiceTargetCell: 'B5',
          practiceExpectedValue: 750000,
          practiceRequiredFormula: 'SUMIF',
        },
      ],
    },
    {
      id: 'lvl_4',
      levelNumber: 4,
      title: 'Data Lookup',
      subtitle: 'Pencarian tabel dengan VLOOKUP, XLOOKUP, INDEX & MATCH',
      isEnabled: true,
      xpReward: 120,
      topics: [
        {
          id: 'top_4_vlookup',
          title: 'Mengambil Data Referensi dengan VLOOKUP & XLOOKUP',
          summary: 'VLOOKUP dan XLOOKUP menghubungkan dua tabel berdasarkan ID atau kode kunci agar tidak perlu mengetik manual.',
          syntax: '=VLOOKUP(kunci, tabel_ref, no_kolom, FALSE)',
          exampleFormula: '=VLOOKUP(A2, D2:E4, 2, FALSE)',
          exampleExplanation: 'Mencari kode di A2 pada kolom D lalu mengambil nilai pasangannya di kolom E.',
          practicePrompt: 'Cari harga untuk kode "P02" di sel B2 menggunakan VLOOKUP dari tabel D2:E3!',
          practiceInitialGrid: { A1: 'Kode', B1: 'Harga', D1: 'Ref Kode', E1: 'Ref Harga', A2: 'P02', B2: '', D2: 'P01', E2: '50000', D3: 'P02', E3: '125000' },
          practiceTargetCell: 'B2',
          practiceExpectedValue: 125000,
          practiceRequiredFormula: 'LOOKUP',
        },
      ],
    },
    {
      id: 'lvl_5',
      levelNumber: 5,
      title: 'Data Cleaning',
      subtitle: 'Remove duplicates, TRIM, LEFT, RIGHT, MID, Text to Columns',
      isEnabled: true,
      xpReward: 110,
      topics: [
        {
          id: 'top_5_trim',
          title: 'Membersihkan Teks Kotor dengan TRIM & LEFT',
          summary: 'TRIM membuang spasi ganda dan spasi di tepi teks. LEFT/RIGHT/MID mengekstrak potongan teks terstruktur.',
          syntax: '=TRIM(sel) · =LEFT(sel, jumlah_karakter)',
          exampleFormula: '=TRIM(A2)',
          exampleExplanation: 'Mengubah "  PT Maju  " menjadi "PT Maju" yang bersih.',
          practicePrompt: 'Bersihkan teks di A2 pada sel B2 menggunakan rumus TRIM!',
          practiceInitialGrid: { A1: 'Data Kotor', B1: 'Data Bersih', A2: '  PT Maju Bersama  ', B2: '' },
          practiceTargetCell: 'B2',
          practiceExpectedValue: 'PT Maju Bersama',
          practiceRequiredFormula: 'TRIM',
        },
      ],
    },
    {
      id: 'lvl_6',
      levelNumber: 6,
      title: 'Data Analysis',
      subtitle: 'Pivot Table, Conditional Formatting & Data Validation',
      isEnabled: true,
      xpReward: 140,
      topics: [
        {
          id: 'top_6_ifs',
          title: 'Analisis Multi-Kriteria dengan SUMIFS & COUNTIFS',
          summary: 'Gunakan SUMIFS ketika laporan membutuhkan lebih dari satu syarat sekaligus (misal: Cabang Jakarta DAN Kategori Elektronik).',
          syntax: '=SUMIFS(range_jumlah, range_krit1, krit1, range_krit2, krit2)',
          exampleFormula: '=SUMIFS(C2:C10, A2:A10, "Jakarta", B2:B10, "Elektronik")',
          exampleExplanation: 'Menghitung total penjualan Elektronik khusus cabang Jakarta.',
          practicePrompt: 'Hitung total penjualan cabang "Jakarta" kategori "ATK" di sel C5 dengan SUMIFS!',
          practiceInitialGrid: { A1: 'Cabang', B1: 'Kategori', C1: 'Omzet', A2: 'Jakarta', B2: 'ATK', C2: '200000', A3: 'Bandung', B3: 'ATK', C3: '300000', A4: 'Jakarta', B4: 'ATK', C4: '500000', B5: 'Hasil', C5: '' },
          practiceTargetCell: 'C5',
          practiceExpectedValue: 700000,
          practiceRequiredFormula: 'SUMIFS',
        },
      ],
    },
    {
      id: 'lvl_7',
      levelNumber: 7,
      title: 'Business Reporting',
      subtitle: 'Menyusun laporan eksekutif, grafik perbandingan & KPI dashboard',
      isEnabled: true,
      xpReward: 160,
      topics: [
        {
          id: 'top_7_round',
          title: 'Pembulatan Rasio & Pencapaian Target (ROUND & IF)',
          summary: 'Laporan manajemen memerlukan persentase pencapaian target yang rapi dan dibulatkan dengan ROUND.',
          syntax: '=ROUND(angka, jumlah_desimal)',
          exampleFormula: '=ROUND(B2/C2*100, 1)',
          exampleExplanation: 'Menghitung persentase realisasi terhadap target hingga 1 angka di belakang koma.',
          practicePrompt: 'Hitung nilai rata-rata bulat (0 desimal) dari B2:B3 di sel B4 dengan =ROUND(AVERAGE(B2:B3), 0)!',
          practiceInitialGrid: { A1: 'Tim', B1: 'Skor', A2: 'Tim A', B2: '85', A3: 'Tim B', B3: '90', A4: 'Rata Bulat', B4: '' },
          practiceTargetCell: 'B4',
          practiceExpectedValue: 88,
          practiceRequiredFormula: 'ROUND',
        },
      ],
    },
    {
      id: 'lvl_8',
      levelNumber: 8,
      title: 'Advanced Excel',
      subtitle: 'Power Query workflow, Dynamic Arrays, serta pengenalan Macro & VBA',
      isEnabled: true,
      xpReward: 200,
      topics: [
        {
          id: 'top_8_macro',
          title: 'Otomatisasi Formula Bertingkat & Pengantar Macro VBA',
          summary: 'Menggabungkan logika AND/OR di dalam IF serta memahami cara kerja Macro untuk merekam rutinitas laporan bulanan.',
          syntax: '=IF(AND(kondisi1, kondisi2), "Lulus", "Perbaiki")',
          exampleFormula: '=IF(AND(B2>=80, C2>=90), "Bonus Penuh", "Standar")',
          exampleExplanation: 'Memberikan Bonus Penuh hanya jika dua syarat terpenuhi sekaligus.',
          practicePrompt: 'Di C2, cek apakah A2>=100 DAN B2>=80 untuk output "Bonus" atau "Normal" memakai IF dan AND!',
          practiceInitialGrid: { A1: 'Penjualan', B1: 'Skor', C1: 'Status', A2: '120', B2: '85', C2: '' },
          practiceTargetCell: 'C2',
          practiceExpectedValue: 'Bonus',
          practiceRequiredFormula: 'AND',
        },
      ],
    },
  ];

  const achievements: Achievement[] = [
    { id: 'ach_first_task', title: 'Hari Pertama Sukses', description: 'Menyelesaikan tugas kantor pertamamu di PT Maju Bersama.', iconName: 'Award', xpBonus: 50, conditionType: 'tasks_completed', threshold: 1 },
    { id: 'ach_perfectionist', title: 'Akurasi Nilai S', description: 'Meraih nilai 95+ pada evaluasi tugas Excel.', iconName: 'CheckCircle2', xpBonus: 80, conditionType: 'perfect_score', threshold: 95 },
    { id: 'ach_scholar', title: 'Pelajar Teladan', description: 'Menyelesaikan minimal 3 modul di Akademi Excel.', iconName: 'BookOpen', xpBonus: 70, conditionType: 'lessons_completed', threshold: 3 },
    { id: 'ach_veteran', title: 'Andalan Departemen', description: 'Menyelesaikan 3 tugas perusahaan dengan sukses.', iconName: 'Briefcase', xpBonus: 150, conditionType: 'tasks_completed', threshold: 3 },
    { id: 'ach_xp_500', title: 'Bintang Naik Daun', description: 'Mengumpulkan total 500 XP karier.', iconName: 'TrendingUp', xpBonus: 100, conditionType: 'xp_reached', threshold: 500 },
  ];

  const dailyMissions: DailyMission[] = [
    { id: 'mis_1', title: 'Selesaikan 1 Tugas Kantor', description: 'Kirim minimal 1 laporan tugas di Simulator Excel.', targetCount: 1, xpReward: 60, cashReward: 200000, type: 'complete_task' },
    { id: 'mis_2', title: 'Latihan di Akademi Excel', description: 'Selesaikan 1 topik latihan interaktif.', targetCount: 1, xpReward: 40, cashReward: 100000, type: 'finish_lesson' },
    { id: 'mis_3', title: 'Komunikasi Tim Kantor', description: 'Balas pesan rekan atau atasan di WhatsApp Kantor.', targetCount: 1, xpReward: 25, cashReward: 50000, type: 'reply_chat' },
  ];

  const inventoryItems: InventoryItem[] = [
    { id: 'item_coffee', name: 'Kopi Arabika Gayo', category: 'Lifestyle', description: 'Menemani lembur menyusun rekap penjualan bulanan.', price: 120000, reputationBonus: 2, iconName: 'Coffee' },
    { id: 'item_mouse', name: 'Mouse Ergonomis Wireless', category: 'Peralatan Kantor', description: 'Mempercepat seleksi sel ribuan baris tanpa pegal.', price: 450000, reputationBonus: 4, iconName: 'Mouse' },
    { id: 'item_keyboard', name: 'Keyboard Mekanikal Office', category: 'Upgrade Meja', description: 'Mengetik rumus SUMIF dan VLOOKUP jadi lebih responsif.', price: 950000, reputationBonus: 6, iconName: 'Keyboard' },
    { id: 'item_monitor', name: 'Monitor Eksternal 27" IPS', category: 'Upgrade Meja', description: 'Membuka dataset besar dan WhatsApp Kantor berdampingan.', price: 2800000, reputationBonus: 10, iconName: 'Monitor' },
    { id: 'item_cert_basic', name: 'Sertifikat Excel Administrasi', category: 'Sertifikat', description: 'Bukti resmi kompetensi dasar pengolahan data kantor.', price: 500000, reputationBonus: 8, iconName: 'FileBadge' },
  ];

  const defaultUser: UserAccount = {
    id: 'usr_nadia',
    username: 'nadia',
    email: 'nadia.pratama@majubersama.co.id',
    passwordHash: hashPasswordSync('nadia123'),
    role: 'user',
    fullName: 'Nadia Pratama',
    employeeId: 'MB-2026-042',
    avatarUrl: '/src/assets/images/avatar_player_1797915869681.jpg',
    companyId: 'comp_maju',
    departmentId: 'dept_admin',
    createdAt: '2026-11-01',
  };

  const defaultAdmin: UserAccount = {
    id: 'adm_hr',
    username: 'admin',
    email: 'admin@majubersama.co.id',
    passwordHash: hashPasswordSync('admin123'),
    role: 'admin',
    fullName: 'Administrator Sistem',
    employeeId: 'MB-ADM-001',
    avatarUrl: '/src/assets/images/avatar_hrd_dimas_1797915871686.jpg',
    companyId: 'comp_maju',
    departmentId: 'dept_hrd',
    createdAt: '2026-01-01',
  };

  const defaultProgress: UserProgress = {
    userId: defaultUser.id,
    xp: 120, // Starts at Junior Admin (Level 2) per scenario 14
    virtualBalance: 3500000,
    reputation: 78,
    streakDays: 1,
    careerLevel: 2,
    completedTaskIds: [],
    activeTaskId: 'task_nov_sales',
    taskStatuses: {
      task_nov_sales: 'Sedang Dikerjakan',
      task_hr_attendance: 'Belum Dimulai',
      task_clean_db: 'Belum Dimulai',
      task_payroll_vlookup: 'Belum Dimulai',
    },
    taskWorkbooks: {},
    taskHintsUsed: {},
    completedTopicIds: [],
    unlockedAchievementIds: [],
    ownedItemIds: ['item_coffee'],
    missionProgress: {},
    claimedMissionIds: [],
    unreadGroupIds: ['grp_general', 'dm_dimas', 'dm_rina'],
    deskNotes:
      'Catatan Hari Pertama:\n- Buka pesan Pak Andi di WhatsApp Kantor\n- Selesaikan Data_Penjualan_November.xlsx sebelum pukul 15.00\n- Rumus utama: SUM, AVERAGE, SUMIF, COUNTIF',
    activityLogs: [
      {
        id: 'act_1',
        timestamp: 'Hari Ini · 08:30',
        title: 'Bergabung di PT Maju Bersama',
        detail: 'Resmi diterima sebagai Junior Admin Departemen Administrasi.',
        type: 'promotion',
      },
      {
        id: 'act_2',
        timestamp: 'Hari Ini · 08:48',
        title: 'Tugas Baru dari Pak Andi',
        detail: 'Rekap Data Penjualan November (150 baris transaksi).',
        type: 'task',
      },
    ],
    submissions: [],
  };

  return {
    users: [defaultUser, defaultAdmin],
    companies,
    departments,
    npcs,
    chatGroups,
    messages,
    datasets: [sales.dataset, attendance.dataset, cleaning, payroll.dataset],
    tasks,
    lessons,
    achievements,
    dailyMissions,
    inventoryItems,
    progressByUser: {
      [defaultUser.id]: defaultProgress,
    },
    appSettings: {
      allowRegistration: true,
      globalXpMultiplier: 1,
      companyAnnouncement: 'Laporan penjualan November ditunggu paling lambat pukul 15.00 WIB.',
    },
  };
}

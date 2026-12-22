import { useState } from 'react';
import {
  Calendar,
  FileSpreadsheet,
  FolderOpen,
  Laptop,
  Package,
  Save,
  StickyNote,
} from 'lucide-react';
import type { AppDatabase, UserAccount, UserProgress } from '../types/game';
import type { UserRoute } from './DashboardView';

interface MejaKerjaViewProps {
  user: UserAccount;
  progress: UserProgress;
  db: AppDatabase;
  onSaveNotes: (notes: string) => void;
  onOpenTaskInExcel: (taskId: string) => void;
  onNavigate: (route: UserRoute) => void;
}

export function MejaKerjaView({
  user,
  progress,
  db,
  onSaveNotes,
  onOpenTaskInExcel,
  onNavigate,
}: MejaKerjaViewProps) {
  const [notes, setNotes] = useState(progress.deskNotes);
  const [savedNotice, setSavedNotice] = useState(false);

  const ownedItems = db.inventoryItems.filter((item) => progress.ownedItemIds.includes(item.id));
  const activeTask =
    db.tasks.find((t) => t.id === progress.activeTaskId) || db.tasks[0];

  const handleSaveNotes = () => {
    onSaveNotes(notes);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Meja Kerja Karyawan</h1>
          <p className="text-sm text-slate-600">
            Area kerja pribadi {user.fullName} · Akses cepat komputer, berkas Excel, catatan kerja, dan perlengkapan.
          </p>
        </div>
        {activeTask && (
          <button
            type="button"
            onClick={() => onOpenTaskInExcel(activeTask.id)}
            className="px-4 py-2.5 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <Laptop className="w-4 h-4" />
            <span>Nyalakan Komputer &amp; Buka Excel</span>
          </button>
        )}
      </div>

      {/* Visual Desk Banner */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 relative min-h-[260px] bg-slate-900">
          <img
            src="/src/assets/images/office_desk_workspace_1797915870917.jpg"
            alt="Meja kerja karyawan di PT Maju Bersama"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent flex flex-col justify-end p-6 text-white">
            <p className="text-xs font-medium text-emerald-300">Workstation · Lantai 4 PT Maju Bersama</p>
            <h2 className="text-xl font-bold mt-1">Komputer Kerja Siap Digunakan</h2>
            <p className="text-xs text-slate-200 mt-1 max-w-lg">
              Pilih berkas di meja atau klik tombol di bawah untuk membuka Simulator Microsoft Excel lengkap dengan formula engine.
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-4 bg-white">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span>Agenda Meja Hari Ini</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">November 2026 · Jam Kerja 08:30 – 17:00 WIB</p>
            <div className="mt-4 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="font-semibold text-slate-900">Pengumuman Kantor:</div>
              <p className="text-slate-600 leading-relaxed">{db.appSettings.companyAnnouncement}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('whatsapp')}
              className="p-3 rounded-lg border border-slate-200 hover:border-emerald-500 text-left transition-colors"
            >
              <div className="text-xs font-semibold text-slate-900">Cek WhatsApp</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {progress.unreadGroupIds.length} chat belum dibaca
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('akademi')}
              className="p-3 rounded-lg border border-slate-200 hover:border-emerald-500 text-left transition-colors"
            >
              <div className="text-xs font-semibold text-slate-900">Buku Panduan</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Akademi Excel Level 1–8</div>
            </button>
          </div>
        </div>
      </section>

      {/* Desk Sections: Files, Sticky Notes, Equipment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Map Berkas Pekerjaan */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <FolderOpen className="w-4 h-4 text-emerald-700" />
            <span>Map Berkas Pekerjaan</span>
          </h2>
          <div className="space-y-2.5">
            {db.tasks
              .filter((t) => t.isActive)
              .map((t) => {
                const ds = db.datasets.find((d) => d.id === t.datasetId);
                const status = progress.taskStatuses[t.id] || 'Belum Dimulai';
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onOpenTaskInExcel(t.id)}
                    className="w-full p-3 rounded-lg border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/30 flex items-center justify-between gap-3 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileSpreadsheet className="w-5 h-5 text-[#107C41] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {ds?.fileName || `${t.title}.xlsx`}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{t.title}</div>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        status === 'Selesai' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {status}
                    </span>
                  </button>
                );
              })}
          </div>
        </section>

        {/* Catatan Meja (Sticky Note) */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-amber-600" />
              <span>Catatan Kerja</span>
            </h2>
            {savedNotice && <span className="text-xs font-semibold text-emerald-700">Tersimpan</span>}
          </div>
          <label htmlFor="desk-notes-textarea" className="sr-only">
            Catatan Meja Kerja
          </label>
          <textarea
            id="desk-notes-textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={7}
            className="flex-1 w-full p-3 text-xs leading-relaxed bg-amber-50/60 border border-amber-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
          />
          <button
            type="button"
            onClick={handleSaveNotes}
            className="mt-3 py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Simpan Catatan</span>
          </button>
        </section>

        {/* Peralatan Kantor di Meja */}
        <section className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-3">
              <Package className="w-4 h-4 text-slate-700" />
              <span>Peralatan Meja</span>
            </h2>
            {ownedItems.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada perlengkapan tambahan di mejamu.</p>
            ) : (
              <ul className="space-y-2">
                {ownedItems.map((item) => (
                  <li key={item.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-xs font-semibold text-slate-900">{item.name}</div>
                    <div className="text-[11px] text-slate-500">{item.category}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('inventaris')}
            className="mt-4 w-full py-2 px-3 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
          >
            Kelola Inventaris Kantor
          </button>
        </section>
      </div>
    </div>
  );
}

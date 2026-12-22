import { useState } from 'react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import type {
  AppDatabase,
  EvaluationCriterion,
  TaskDefinition,
  TaskDifficulty,
} from '../types/game';

interface AdminTaskBuilderProps {
  db: AppDatabase;
  editingTask: TaskDefinition | null;
  onSaveTask: (task: TaskDefinition) => void;
  onCancel: () => void;
}

export function AdminTaskBuilder({
  db,
  editingTask,
  onSaveTask,
  onCancel,
}: AdminTaskBuilderProps) {
  const [title, setTitle] = useState(editingTask?.title || '');
  const [description, setDescription] = useState(editingTask?.description || '');
  const [department, setDepartment] = useState(editingTask?.department || db.departments[0]?.name || 'Administrasi');
  const [difficulty, setDifficulty] = useState<TaskDifficulty>(editingTask?.difficulty || 'Menengah');
  const [senderNpcId, setSenderNpcId] = useState(editingTask?.senderNpcId || db.npcs[0]?.id || 'npc_andi');
  const [triggerGroupId, setTriggerGroupId] = useState(editingTask?.triggerGroupId || db.chatGroups[0]?.id || 'grp_general');
  const [datasetId, setDatasetId] = useState(editingTask?.datasetId || db.datasets[0]?.id || 'ds_sales_nov');
  const [deadlineLabel, setDeadlineLabel] = useState(editingTask?.deadlineLabel || 'Besok, 16:00 WIB');
  const [skillsInput, setSkillsInput] = useState(editingTask?.skills.join(', ') || 'SUM, SUMIF');
  const [instructionsText, setInstructionsText] = useState(
    editingTask?.instructions.join('\n') || 'Buka dataset.\nIsi sel target dengan formula Excel yang diminta.'
  );
  const [hint1, setHint1] = useState(editingTask?.hints.hint1Concept || 'Gunakan formula agregasi sesuai kriteria tugas.');
  const [hint2Text, setHint2Text] = useState(editingTask?.hints.hint2Steps.join('\n') || 'Pilih sel target.\nKetik formula diawali tanda =.');
  const [hint3, setHint3] = useState(editingTask?.hints.hint3FormulaExample || '=SUM(H2:H151)');
  const [xpReward, setXpReward] = useState(editingTask?.xpReward ?? 150);
  const [salaryReward, setSalaryReward] = useState(editingTask?.salaryReward ?? 500000);
  const [reputationReward, setReputationReward] = useState(editingTask?.reputationReward ?? 8);
  const [completionNpcMessage, setCompletionNpcMessage] = useState(
    editingTask?.completionNpcMessage || 'Laporan sudah diterima dengan baik! Kerja bagus.'
  );
  const [criteria, setCriteria] = useState<EvaluationCriterion[]>(
    editingTask?.criteria || [
      {
        id: `crit_${Date.now()}`,
        label: 'Hasil Perhitungan Utama',
        sheetName: db.datasets[0]?.sheets[0]?.name || 'Data_Penjualan',
        cellAddress: 'K3',
        expectedType: 'nonEmpty',
        requiredFormulaKeywords: ['SUM'],
        points: 100,
      },
    ]
  );
  const [error, setError] = useState<string | null>(null);

  const selectedDataset = db.datasets.find((d) => d.id === datasetId) || db.datasets[0];

  const handleAddCriterion = () => {
    setCriteria((prev) => [
      ...prev,
      {
        id: `crit_${Date.now()}_${prev.length}`,
        label: `Kriteria ${prev.length + 1}`,
        sheetName: selectedDataset?.sheets[0]?.name || 'Sheet1',
        cellAddress: 'B2',
        expectedType: 'nonEmpty',
        requiredFormulaKeywords: [],
        points: 25,
      },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Nama tugas dan deskripsi wajib diisi.');
      return;
    }
    if (criteria.length === 0) {
      setError('Minimal harus ada 1 kriteria penilaian.');
      return;
    }

    const nextTask: TaskDefinition = {
      id: editingTask?.id || `task_${Date.now()}`,
      order: editingTask?.order || db.tasks.length + 1,
      title: title.trim(),
      description: description.trim(),
      department,
      difficulty,
      senderNpcId,
      triggerGroupId,
      deadlineLabel: deadlineLabel.trim() || 'Hari Ini',
      datasetId,
      skills: skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      instructions: instructionsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      hints: {
        hint1Concept: hint1.trim(),
        hint2Steps: hint2Text
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        hint3FormulaExample: hint3.trim(),
      },
      criteria,
      xpReward: Number(xpReward) || 100,
      salaryReward: Number(salaryReward) || 250000,
      reputationReward: Number(reputationReward) || 5,
      completionNpcMessage: completionNpcMessage.trim(),
      isActive: editingTask ? editingTask.isActive : true,
    };

    onSaveTask(nextTask);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {editingTask ? `Edit Tugas: ${editingTask.title}` : 'Visual Task Builder — Buat Tugas Baru'}
          </h2>
          <p className="text-xs text-slate-500">
            Tugas yang disimpan langsung tersedia di Daftar Tugas dan dapat dikirimkan ke WhatsApp Kantor.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Tutup Task Builder"
          className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="tb-title" className="block text-xs font-semibold text-slate-700 mb-1">
            Nama Tugas
          </label>
          <input
            id="tb-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Rekap Pengeluaran Operasional Desember"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label htmlFor="tb-dept" className="block text-xs font-semibold text-slate-700 mb-1">
            Departemen
          </label>
          <input
            id="tb-dept"
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="tb-desc" className="block text-xs font-semibold text-slate-700 mb-1">
            Deskripsi Pekerjaan
          </label>
          <textarea
            id="tb-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan konteks pekerjaan dunia nyata untuk karyawan..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label htmlFor="tb-diff" className="block text-xs font-semibold text-slate-700 mb-1">
            Tingkat Kesulitan
          </label>
          <select
            id="tb-diff"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as TaskDifficulty)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="Pemula">Pemula</option>
            <option value="Menengah">Menengah</option>
            <option value="Mahir">Mahir</option>
            <option value="Profesional">Profesional</option>
          </select>
        </div>

        <div>
          <label htmlFor="tb-ds" className="block text-xs font-semibold text-slate-700 mb-1">
            Dataset Excel
          </label>
          <select
            id="tb-ds"
            value={datasetId}
            onChange={(e) => setDatasetId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {db.datasets.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fileName} — {d.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tb-npc" className="block text-xs font-semibold text-slate-700 mb-1">
            Pengirim Tugas (NPC)
          </label>
          <select
            id="tb-npc"
            value={senderNpcId}
            onChange={(e) => setSenderNpcId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {db.npcs.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} ({n.role})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tb-grp" className="block text-xs font-semibold text-slate-700 mb-1">
            Grup / Chat Pengiriman WhatsApp
          </label>
          <select
            id="tb-grp"
            value={triggerGroupId}
            onChange={(e) => setTriggerGroupId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {db.chatGroups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tb-skills" className="block text-xs font-semibold text-slate-700 mb-1">
            Keterampilan / Formula (pisahkan dengan koma)
          </label>
          <input
            id="tb-skills"
            type="text"
            value={skillsInput}
            onChange={(e) => setSkillsInput(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label htmlFor="tb-deadline" className="block text-xs font-semibold text-slate-700 mb-1">
            Deadline
          </label>
          <input
            id="tb-deadline"
            type="text"
            value={deadlineLabel}
            onChange={(e) => setDeadlineLabel(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div className="md:col-span-2 grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="tb-xp" className="block text-xs font-semibold text-slate-700 mb-1">
              Reward XP
            </label>
            <input
              id="tb-xp"
              type="number"
              value={xpReward}
              onChange={(e) => setXpReward(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="tb-sal" className="block text-xs font-semibold text-slate-700 mb-1">
              Reward Gaji (Rp)
            </label>
            <input
              id="tb-sal"
              type="number"
              value={salaryReward}
              onChange={(e) => setSalaryReward(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="tb-rep" className="block text-xs font-semibold text-slate-700 mb-1">
              Reward Reputasi
            </label>
            <input
              id="tb-rep"
              type="number"
              value={reputationReward}
              onChange={(e) => setReputationReward(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Instructions & 3-Tier Hints */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-200 pt-4">
        <div>
          <label htmlFor="tb-inst" className="block text-xs font-semibold text-slate-700 mb-1">
            Instruksi Langkah (1 baris = 1 langkah)
          </label>
          <textarea
            id="tb-inst"
            rows={4}
            value={instructionsText}
            onChange={(e) => setInstructionsText(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>
        <div className="space-y-2.5">
          <div>
            <label htmlFor="tb-h1" className="block text-xs font-semibold text-slate-700 mb-1">
              Hint 1 (Konsep)
            </label>
            <input
              id="tb-h1"
              type="text"
              value={hint1}
              onChange={(e) => setHint1(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="tb-h2" className="block text-xs font-semibold text-slate-700 mb-1">
              Hint 2 (Langkah)
            </label>
            <input
              id="tb-h2"
              type="text"
              value={hint2Text}
              onChange={(e) => setHint2Text(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="tb-h3" className="block text-xs font-semibold text-slate-700 mb-1">
              Hint 3 (Contoh Formula)
            </label>
            <input
              id="tb-h3"
              type="text"
              value={hint3}
              onChange={(e) => setHint3(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Criteria Builder */}
      <div className="border-t border-slate-200 pt-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Kriteria Penilaian Otomatis</h3>
          <button
            type="button"
            onClick={handleAddCriterion}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Kriteria</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {criteria.map((c, idx) => (
            <div
              key={c.id}
              className="p-3 rounded-lg bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-6 gap-2 items-end"
            >
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Label Kriteria</label>
                <input
                  type="text"
                  value={c.label}
                  onChange={(e) => {
                    const copy = [...criteria];
                    copy[idx] = { ...c, label: e.target.value };
                    setCriteria(copy);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Sheet</label>
                <input
                  type="text"
                  value={c.sheetName}
                  onChange={(e) => {
                    const copy = [...criteria];
                    copy[idx] = { ...c, sheetName: e.target.value };
                    setCriteria(copy);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Sel (A1)</label>
                <input
                  type="text"
                  value={c.cellAddress}
                  onChange={(e) => {
                    const copy = [...criteria];
                    copy[idx] = { ...c, cellAddress: e.target.value.toUpperCase() };
                    setCriteria(copy);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Formula Wajib</label>
                <input
                  type="text"
                  value={(c.requiredFormulaKeywords || []).join(',')}
                  onChange={(e) => {
                    const copy = [...criteria];
                    copy[idx] = {
                      ...c,
                      requiredFormulaKeywords: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    };
                    setCriteria(copy);
                  }}
                  placeholder="SUM, SUMIF"
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex-1">
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Bobot</label>
                  <input
                    type="number"
                    value={c.points}
                    onChange={(e) => {
                      const copy = [...criteria];
                      copy[idx] = { ...c, points: Number(e.target.value) || 10 };
                      setCriteria(copy);
                    }}
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  aria-label="Hapus Kriteria"
                  onClick={() => setCriteria((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="tb-resp" className="block text-xs font-semibold text-slate-700 mb-1">
          Pesan Balasan NPC Saat Tugas Selesai
        </label>
        <input
          id="tb-resp"
          type="text"
          value={completionNpcMessage}
          onChange={(e) => setCompletionNpcMessage(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Batal
        </button>
        <button
          type="submit"
          className="px-5 py-2 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          <span>Simpan Tugas</span>
        </button>
      </div>
    </form>
  );
}

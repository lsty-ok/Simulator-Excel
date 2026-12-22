import { CheckCircle2, Package, ShoppingBag, Wallet } from 'lucide-react';
import type { AppDatabase, InventoryItem, UserProgress } from '../types/game';

interface InventoryViewProps {
  db: AppDatabase;
  progress: UserProgress;
  onBuyItem: (item: InventoryItem) => void;
}

export function InventoryView({ db, progress, onBuyItem }: InventoryViewProps) {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventaris &amp; Koperasi Kantor</h1>
          <p className="text-sm text-slate-600">
            Gunakan saldo gaji virtual untuk melengkapi meja kerja, perlengkapan kantor, dan sertifikat keahlian.
          </p>
        </div>
        <div className="bg-white border border-slate-200 px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm font-bold text-emerald-800 tabular-nums">
          <Wallet className="w-4 h-4" />
          <span>Saldo: Rp {progress.virtualBalance.toLocaleString('id-ID')}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {db.inventoryItems.map((item) => {
          const owned = progress.ownedItemIds.includes(item.id);
          const canAfford = progress.virtualBalance >= item.price;
          return (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{item.category}</span>
                  <span className="font-semibold text-amber-700">+{item.reputationBonus} Reputasi</span>
                </div>
                <div className="flex items-center gap-2.5 mt-2">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
                    <Package className="w-5 h-5" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">{item.name}</h2>
                </div>
                <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{item.description}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="text-sm font-bold text-slate-900 tabular-nums">
                  Rp {item.price.toLocaleString('id-ID')}
                </div>
                {owned ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Dimiliki</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyItem(item)}
                    className="px-3.5 py-2 rounded-lg bg-[#107C41] hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{canAfford ? 'Beli Item' : 'Saldo Kurang'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

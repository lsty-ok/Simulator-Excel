import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, FileSpreadsheet, Send, Users } from 'lucide-react';
import type { AppDatabase, UserAccount, UserProgress } from '../types/game';
import { Avatar } from './Avatar';

interface WhatsAppViewProps {
  user: UserAccount;
  progress: UserProgress;
  db: AppDatabase;
  selectedGroupId: string;
  onSelectGroup: (groupId: string) => void;
  onSendMessage: (groupId: string, text: string) => void;
  onOpenTaskInExcel: (taskId: string) => void;
}

const QUICK_REPLIES = [
  'Siap Pak, segera saya kerjakan sekarang!',
  'Permisi Bu Rina, boleh minta tips untuk rumus tugas ini?',
  'Laporan Excel sudah saya cek ulang dan siap dikirim.',
];

export function WhatsAppView({
  user,
  progress,
  db,
  selectedGroupId,
  onSelectGroup,
  onSendMessage,
  onOpenTaskInExcel,
}: WhatsAppViewProps) {
  const [draft, setDraft] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const prevGroupIdRef = useRef(selectedGroupId);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeGroup = db.chatGroups.find((g) => g.id === selectedGroupId) || db.chatGroups[0];
  const groupMessages = db.messages.filter((m) => m.groupId === activeGroup?.id);

  useEffect(() => {
    if (prevGroupIdRef.current !== selectedGroupId) {
      prevGroupIdRef.current = selectedGroupId;
      setMobileShowChat(true);
    }
  }, [selectedGroupId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeGroup?.id, groupMessages.length]);

  const filteredGroups = db.chatGroups.filter((g) =>
    g.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeGroup) return;
    onSendMessage(activeGroup.id, draft.trim());
    setDraft('');
  };

  return (
    <div className="h-[calc(100vh-3.75rem)] flex bg-white overflow-hidden">
      {/* Left Sidebar: Chat List */}
      <aside
        className={`w-full md:w-80 border-r border-slate-200 flex-col bg-white shrink-0 ${
          mobileShowChat ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-3.5 bg-[#008069] text-white flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold">WhatsApp Kantor</h1>
            <p className="text-[11px] text-emerald-100">Komunikasi Internal PT Maju Bersama</p>
          </div>
          <Users className="w-5 h-5 text-emerald-100" />
        </div>

        <div className="p-2.5 border-b border-slate-200 bg-slate-50">
          <label htmlFor="wa-search" className="sr-only">
            Cari percakapan
          </label>
          <input
            id="wa-search"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari grup atau rekan kerja..."
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#008069]"
          />
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filteredGroups.map((grp) => {
            const msgs = db.messages.filter((m) => m.groupId === grp.id);
            const last = msgs[msgs.length - 1];
            const isActive = grp.id === activeGroup?.id;
            const isUnread = progress.unreadGroupIds.includes(grp.id);
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => {
                  onSelectGroup(grp.id);
                  setMobileShowChat(true);
                }}
                className={`w-full p-3.5 flex items-start gap-3 text-left transition-colors ${
                  isActive ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <Avatar
                  src={grp.avatarUrl}
                  alt={grp.name}
                  initials={grp.initials}
                  accentColor={grp.type === 'group' ? '#075E54' : '#008069'}
                  sizeClass="w-10 h-10 text-xs"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">{grp.name}</span>
                    <span className="text-[11px] text-slate-400 font-mono shrink-0">
                      {last?.timestamp || ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-slate-600 truncate">
                      {last ? `${last.senderName}: ${last.text}` : grp.description}
                    </p>
                    {isUnread && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#008069] text-white text-[10px] font-bold shrink-0">
                        Baru
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Chat Conversation Stage */}
      {activeGroup ? (
        <section
          className={`flex-1 flex-col min-w-0 bg-[#EFEAE2] ${
            mobileShowChat ? 'flex' : 'hidden md:flex'
          }`}
        >
          {/* Active Group Header */}
          <div className="px-4 md:px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileShowChat(false)}
                aria-label="Kembali ke daftar chat"
                className="md:hidden p-1.5 -ml-1 rounded-lg hover:bg-slate-200 text-slate-700"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <Avatar
                src={activeGroup.avatarUrl}
                alt={activeGroup.name}
                initials={activeGroup.initials}
                accentColor="#075E54"
                sizeClass="w-10 h-10 text-xs"
              />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 truncate">{activeGroup.name}</h2>
                <p className="text-xs text-slate-500 truncate">{activeGroup.description}</p>
              </div>
            </div>
            <div className="text-xs text-slate-500 hidden md:block">
              {activeGroup.memberIds.length} anggota
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 space-y-3">
            {groupMessages.map((msg) => {
              const isPlayer = msg.senderId === 'player' || msg.senderId === user.id;
              const isSystem = msg.senderId === 'system';
              const npc = db.npcs.find((n) => n.id === msg.senderId);

              if (isSystem) {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs px-4 py-1.5 rounded-lg max-w-md text-center">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 sm:gap-2.5 min-w-0 ${isPlayer ? 'justify-end' : 'justify-start'}`}
                >
                  {!isPlayer && (
                    <Avatar
                      src={npc?.avatarUrl}
                      alt={msg.senderName}
                      initials={npc?.initials || msg.senderName.slice(0, 2).toUpperCase()}
                      accentColor={npc?.accentColor || '#1E3A8A'}
                      sizeClass="w-8 h-8 text-[11px]"
                    />
                  )}
                  <div
                    className={`min-w-0 max-w-[calc(100%-2.75rem)] sm:max-w-lg rounded-xl px-3.5 sm:px-4 py-2.5 shadow-xs border ${
                      isPlayer
                        ? 'bg-[#D9FDD3] border-emerald-200 text-slate-900'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    {!isPlayer && (
                      <div className="text-xs font-bold text-[#008069] mb-1 break-words">
                        {msg.senderName}
                        {npc ? ` · ${npc.role}` : ''}
                      </div>
                    )}
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.text}</p>

                    {msg.attachment && (
                      <div className="mt-2.5 p-2.5 sm:p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-[#107C41] text-white flex items-center justify-center shrink-0">
                            <FileSpreadsheet className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {msg.attachment.fileName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {msg.attachment.subtitle}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenTaskInExcel(msg.attachment!.taskId)}
                          className="w-full sm:w-auto px-3 py-1.5 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-xs font-semibold shrink-0 transition-colors text-center"
                        >
                          Buka Tugas
                        </button>
                      </div>
                    )}

                    <div className="text-[10px] text-slate-400 font-mono text-right mt-1 tabular-nums">
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Quick Replies & Input Bar */}
          <div className="bg-slate-50 border-t border-slate-200 p-3 space-y-2 shrink-0">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-[11px] font-medium text-slate-500 shrink-0">Balasan Cepat:</span>
              {QUICK_REPLIES.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  onClick={() => onSendMessage(activeGroup.id, qr)}
                  className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-[#008069] text-xs text-slate-700 whitespace-nowrap shrink-0 transition-colors"
                >
                  {qr}
                </button>
              ))}
            </div>
            <form onSubmit={handleSend} className="flex items-center gap-2">
              <label htmlFor="wa-message-input" className="sr-only">
                Ketik pesan WhatsApp Kantor
              </label>
              <input
                id="wa-message-input"
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Kirim pesan ke ${activeGroup.name}...`}
                className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#008069]"
              />
              <button
                type="submit"
                aria-label="Kirim Pesan"
                className="px-4 py-2.5 rounded-lg bg-[#008069] hover:bg-emerald-800 text-white text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Kirim</span>
              </button>
            </form>
          </div>
        </section>
      ) : null}
    </div>
  );
}

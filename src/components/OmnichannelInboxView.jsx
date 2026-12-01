import React, { useState } from 'react';
import {
  Inbox,
  Users,
  Send,
  Bot,
  UserCheck,
  CheckCircle,
  Download,
  Plus,
  Trash2,
  MessageCircle
} from 'lucide-react';

const CHANNEL_BADGES = {
  widget: { label: 'Widget Site', cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' },
  whatsapp: { label: 'WhatsApp', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  instagram: { label: 'Instagram', cls: 'bg-pink-500/15 text-pink-300 border-pink-500/30' },
  telegram: { label: 'Telegram', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  discord: { label: 'Discord', cls: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
  api: { label: 'API REST', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' }
};

export default function OmnichannelInboxView({
  db,
  onOperatorReply,
  onChangeThreadStatus,
  onSimulateIncoming,
  onSaveLead,
  onDeleteLead
}) {
  const [tab, setTab] = useState('inbox'); // 'inbox' | 'leads'
  const [selectedId, setSelectedId] = useState(db.inbox?.[0]?.id || null);
  const [replyText, setReplyText] = useState('');
  const [simModal, setSimModal] = useState(false);
  const [simChannel, setSimChannel] = useState('whatsapp');
  const [simName, setSimName] = useState('Carlos Mendes');
  const [simText, setSimText] = useState('Olá! Quero contratar o Plano Pro. Meu WhatsApp é (11) 99123-4567 e email carlos@loja.com.br');

  const threads = db.inbox || [];
  const activeThread = threads.find(t => t.id === selectedId) || threads[0] || null;

  const exportLeadsCsv = () => {
    const rows = [
      ['Nome', 'Email', 'Telefone', 'Canal', 'Interesse', 'Status', 'Data'],
      ...(db.leads || []).map(l => [
        l.name,
        l.email,
        l.phone,
        l.channel,
        (l.interest || '').replace(/"/g, '""'),
        l.status,
        l.createdAt
      ])
    ];
    const csv = rows.map(r => r.map(v => `"${v || ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leads-omnibot.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendOperator = async e => {
    e.preventDefault();
    if (!replyText.trim() || !activeThread) return;
    const t = replyText;
    setReplyText('');
    await onOperatorReply(activeThread.id, t);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-950">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Inbox className="w-5 h-5 text-indigo-400" /> Central Comercial Omnichannel & CRM
          </h1>
          <p className="text-xs text-slate-400">
            Monitore conversas do Site, WhatsApp, Telegram e Discord em tempo real, assuma o atendimento humano e gerencie Leads.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSimModal(!simModal)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" /> Simular Cliente Externo
          </button>

          <div className="flex bg-slate-200 dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-slate-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab('inbox')}
              className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                tab === 'inbox' ? 'bg-indigo-600 text-white' : 'text-slate-400'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" /> Atendimento Ao Vivo ({threads.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('leads')}
              className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                tab === 'leads' ? 'bg-indigo-600 text-white' : 'text-slate-400'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> CRM de Leads ({db.leads?.length || 0})
            </button>
          </div>
        </div>
      </div>

      {/* Modal Simulador Omnichannel */}
      {simModal && (
        <div className="mx-6 mt-4 p-4 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-emerald-500/40 space-y-3">
          <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
            <MessageCircle className="w-4 h-4" /> Simular Mensagem Chegando de Cliente (Testa IA + RAG + Captura Automática de Lead!)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={simChannel}
              onChange={e => setSimChannel(e.target.value)}
              className="px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
            >
              <option value="whatsapp">WhatsApp</option>
              <option value="instagram">Instagram Direct/Post</option>
              <option value="widget">Widget do Site</option>
              <option value="telegram">Telegram</option>
              <option value="discord">Discord</option>
            </select>
            <input
              value={simName}
              onChange={e => setSimName(e.target.value)}
              placeholder="Nome do cliente"
              className="px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
            />
            <input
              value={simText}
              onChange={e => setSimText(e.target.value)}
              placeholder="Mensagem do cliente..."
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSimModal(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await onSimulateIncoming({
                  sessionId: `sim-${simChannel}-${simName.toLowerCase().replace(/\s+/g, '-')}`,
                  channel: simChannel,
                  customerName: simName,
                  text: simText
                });
                if (res?.thread?.id) setSelectedId(res.thread.id);
                setSimModal(false);
              }}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
            >
              Disparar Mensagem Agora
            </button>
          </div>
        </div>
      )}

      {/* CONTEÚDO INBOX */}
      {tab === 'inbox' ? (
        <div className="flex-1 flex overflow-hidden">
          {/* Lista de Clientes */}
          <div className="w-80 border-r border-slate-200 dark:border-slate-800 overflow-y-auto p-3 space-y-2 bg-slate-50/60 dark:bg-slate-900/40">
            {threads.map(t => {
              const badge = CHANNEL_BADGES[t.channel] || CHANNEL_BADGES.widget;
              const isSelected = t.id === activeThread?.id;
              const lastMsg = t.messages?.[t.messages.length - 1];
              return (
                <div
                  key={t.id}
                  onClick={() => {
                    setSelectedId(t.id);
                    if (t.unread) onChangeThreadStatus(t.id, { unread: 0 });
                  }}
                  className={`p-3.5 rounded-xl cursor-pointer border transition ${
                    isSelected
                      ? 'bg-indigo-600/15 border-indigo-500/50'
                      : 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm truncate">{t.customerName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] border ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  {t.sentimentLabel && (
                    <div
                      className={`mt-1 text-[10px] font-semibold ${
                        t.sentiment === 'urgent'
                          ? 'text-rose-400'
                          : t.sentiment === 'hot'
                          ? 'text-amber-300'
                          : 'text-slate-400'
                      }`}
                    >
                      {t.sentimentLabel}
                    </div>
                  )}
                  <p className="text-xs text-slate-400 truncate mt-1.5">
                    {lastMsg?.text || 'Sem mensagens'}
                  </p>
                  <div className="flex items-center justify-between mt-2 text-[10px]">
                    <span
                      className={
                        t.status === 'human'
                          ? 'text-amber-400 font-semibold'
                          : t.status === 'resolved'
                          ? 'text-emerald-400'
                          : 'text-indigo-400'
                      }
                    >
                      {t.status === 'human'
                        ? 'Atendimento Humano'
                        : t.status === 'resolved'
                        ? 'Finalizado'
                        : 'IA Automática'}
                    </span>
                    {t.unread > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white font-bold">
                        {t.unread}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Janela de Conversa com o Cliente */}
          {activeThread ? (
            <div className="flex-1 flex flex-col bg-white dark:bg-slate-950">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm">{activeThread.customerName}</h3>
                  <p className="text-xs text-slate-400">
                    {activeThread.customerContact || 'Contato ainda não informado'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {activeThread.status !== 'human' ? (
                    <button
                      type="button"
                      onClick={() => onChangeThreadStatus(activeThread.id, { status: 'human' })}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" /> Assumir Humano
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onChangeThreadStatus(activeThread.id, { status: 'bot' })}
                      className="px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-300 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Bot className="w-3.5 h-3.5" /> Devolver p/ IA
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onChangeThreadStatus(activeThread.id, { status: 'resolved' })}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Resolver
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {activeThread.messages.map(m => {
                  const isCust = m.sender === 'customer';
                  const isOp = m.sender === 'operator';
                  return (
                    <div
                      key={m.id}
                      className={`flex ${isCust ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                          isCust
                            ? 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
                            : isOp
                            ? 'bg-amber-600 text-white'
                            : 'bg-indigo-600 text-white'
                        }`}
                      >
                        <div className="text-[10px] opacity-75 mb-1 font-semibold flex items-center gap-1">
                          {isCust ? (
                            activeThread.customerName
                          ) : isOp ? (
                            <>
                              <UserCheck className="w-3 h-3" /> Atendente Humano
                            </>
                          ) : (
                            <>
                              <Bot className="w-3 h-3" /> Resposta da IA
                            </>
                          )}
                        </div>
                        <div className="whitespace-pre-wrap">{m.text}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSendOperator}
                className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2"
              >
                <input
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  placeholder="Responder como Atendente Humano (pausa a IA automaticamente nesta conversa)..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-sm focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> Enviar Resposta Humana
                </button>
              </form>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
              Nenhuma conversa selecionada.
            </div>
          )}
        </div>
      ) : (
        /* CONTEÚDO CRM DE LEADS (QUADRO KANBAN VISUAL + PLANILHA) */
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-base flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-400" /> Funil Kanban de Vendas & CRM Inteligente
              </h2>
              <p className="text-xs text-slate-400">
                Valor potencial no Funil:{' '}
                <strong className="text-emerald-400">
                  R${' '}
                  {(db.leads || [])
                    .reduce((acc, l) => acc + Number(l.dealValue || 247), 0)
                    .toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </strong>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  onSaveLead({
                    name: 'Novo Cliente Potencial',
                    email: 'cliente@empresa.com',
                    phone: '(11) 99999-0000',
                    channel: 'whatsapp',
                    dealValue: 247,
                    temperature: 'hot',
                    interest: 'Interesse no Plano Pro',
                    status: 'Novo'
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Adicionar Lead
              </button>
              <button
                type="button"
                onClick={exportLeadsCsv}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Exportar CSV
              </button>
            </div>
          </div>

          {/* QUADRO KANBAN DE 4 ESTÁGIOS */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {['Novo', 'Qualificado', 'Em Negociação', 'Fechado / Ganho'].map(stage => {
              const stageLeads = (db.leads || []).filter(
                l => (l.status || 'Novo') === stage
              );
              const stageSum = stageLeads.reduce((s, l) => s + Number(l.dealValue || 247), 0);
              return (
                <div
                  key={stage}
                  className="rounded-2xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-col gap-3 min-h-[380px]"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                    <div>
                      <div className="font-bold text-xs uppercase tracking-wider text-indigo-300">
                        {stage} ({stageLeads.length})
                      </div>
                      <div className="text-[11px] text-emerald-400 font-semibold">
                        R$ {stageSum.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 flex-1">
                    {stageLeads.map(lead => (
                      <div
                        key={lead.id}
                        className="p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-xs">{lead.name}</div>
                            <div className="text-[10px] text-slate-400">
                              {lead.phone || lead.email || 'Sem contato'}
                            </div>
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-bold">
                            {lead.temperature === 'hot' ? 'Quente' : 'Morno'}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-300 line-clamp-2">{lead.interest}</p>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
                          <span className="font-mono font-bold text-emerald-400">
                            R$ {Number(lead.dealValue || 247).toFixed(0)}
                          </span>
                          <div className="flex items-center gap-1">
                            <select
                              value={lead.status || 'Novo'}
                              onChange={e => onSaveLead({ ...lead, status: e.target.value })}
                              className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px]"
                            >
                              <option>Novo</option>
                              <option>Qualificado</option>
                              <option>Em Negociação</option>
                              <option>Fechado / Ganho</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => onDeleteLead(lead.id)}
                              className="p-1 text-rose-400 hover:bg-rose-500/20 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

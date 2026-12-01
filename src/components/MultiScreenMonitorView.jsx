import React, { useState } from 'react';
import {
  LayoutGrid,
  Maximize2,
  Minimize2,
  Power,
  Send,
  PlusCircle,
  Smartphone,
  Instagram,
  MessageCircle,
  Globe,
  Bot,
  UserCheck,
  Zap
} from 'lucide-react';

const PANELS = [
  {
    channel: 'whatsapp',
    title: 'WhatsApp Ao Vivo',
    icon: Smartphone,
    headerBg: 'bg-[#00a884]',
    bubbleOut: 'bg-[#005c4b] text-white',
    bubbleIn: 'bg-[#202c33] text-slate-100',
    canvasBg: 'bg-[#0b141a]',
    sampleName: 'Marcos (WhatsApp)',
    sampleMsg: 'Olá! Quais são os planos e como pago no PIX?'
  },
  {
    channel: 'instagram',
    title: 'Instagram Direct & Posts',
    icon: Instagram,
    headerBg: 'bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500',
    bubbleOut: 'bg-gradient-to-r from-purple-600 to-pink-600 text-white',
    bubbleIn: 'bg-slate-800 text-slate-100',
    canvasBg: 'bg-[#0c0a14]',
    sampleName: '@camila.store',
    sampleMsg: 'EU QUERO receber a oferta no Direct!'
  },
  {
    channel: 'telegram',
    title: 'Telegram Ao Vivo',
    icon: MessageCircle,
    headerBg: 'bg-[#24A1DE]',
    bubbleOut: 'bg-[#2b5278] text-white',
    bubbleIn: 'bg-[#182533] text-slate-100',
    canvasBg: 'bg-[#0e1621]',
    sampleName: '@bruno_tg',
    sampleMsg: 'Oi! Vocês têm teste grátis de 7 dias?'
  },
  {
    channel: 'widget',
    title: 'Chat do Site (Widget)',
    icon: Globe,
    headerBg: 'bg-indigo-600',
    bubbleOut: 'bg-indigo-600 text-white',
    bubbleIn: 'bg-slate-800 text-slate-100',
    canvasBg: 'bg-slate-950',
    sampleName: 'Visitante do Site',
    sampleMsg: 'Olá! Meu email é contato@cliente.com.br, quero conhecer o plano Pro!'
  }
];

function ChannelScreenCard({
  panel,
  threads,
  autoEnabled,
  expanded,
  onToggleExpand,
  onToggleBot,
  onOperatorReply,
  onSimulateIncoming
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [reply, setReply] = useState('');

  const activeThread =
    threads.find(t => t.id === selectedId) || threads[0] || null;

  const Icon = panel.icon;

  const handleSend = async e => {
    e.preventDefault();
    if (!reply.trim() || !activeThread) return;
    const txt = reply;
    setReply('');
    await onOperatorReply(activeThread.id, txt);
  };

  return (
    <div className="rounded-2xl border border-slate-700/80 overflow-hidden flex flex-col shadow-xl bg-slate-900 h-full min-h-[370px]">
      {/* Cabeçalho com a Identidade Visual Real de Cada Rede! */}
      <div className={`${panel.headerBg} px-3.5 py-2.5 text-white flex items-center justify-between gap-2 shrink-0`}>
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="font-bold text-xs sm:text-sm truncate">{panel.title}</span>
          <span className="px-2 py-0.5 rounded-full bg-black/25 text-[10px] font-bold">
            {threads.length} chat(s)
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleBot(panel.channel, !autoEnabled)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition ${
              autoEnabled ? 'bg-white text-slate-900' : 'bg-black/35 text-white/80'
            }`}
            title="Ligar / Pausar resposta automática neste canal"
          >
            <Power className="w-3 h-3" />
            {autoEnabled ? 'IA ON' : 'Pausado'}
          </button>

          <button
            type="button"
            onClick={async () => {
              const res = await onSimulateIncoming({
                sessionId: `multi-${panel.channel}-${Date.now().toString().slice(-4)}`,
                channel: panel.channel,
                customerName: panel.sampleName,
                text: panel.sampleMsg
              });
              if (res?.thread?.id) setSelectedId(res.thread.id);
            }}
            className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 text-white"
            title="Simular cliente entrando neste canal agora"
          >
            <PlusCircle className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 text-white"
            title={expanded ? 'Voltar para 4 Telas' : 'Expandir esta Tela'}
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Barra de Conversas do Canal + Área de Mensagens */}
      <div className="flex-1 flex overflow-hidden">
        {/* Mini-lista lateral de contatos deste canal */}
        <div className="w-36 sm:w-44 border-r border-slate-800 bg-slate-900/95 overflow-y-auto divide-y divide-slate-800/70 shrink-0">
          {threads.length === 0 ? (
            <div className="p-3 text-[11px] text-slate-400 text-center">
              Sem conversas ainda. Clique no <strong>+</strong> acima para testar!
            </div>
          ) : (
            threads.map(t => {
              const isSel = t.id === activeThread?.id;
              const last = t.messages?.[t.messages.length - 1];
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full p-2.5 text-left transition ${
                    isSel ? 'bg-slate-800' : 'hover:bg-slate-800/50'
                  }`}
                >
                  <div className="font-bold text-xs text-slate-100 truncate">{t.customerName}</div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">
                    {last?.text || 'Conversa aberta'}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Tela de Mensagens do Canal */}
        <div className={`flex-1 flex flex-col ${panel.canvasBg} overflow-hidden`}>
          {activeThread ? (
            <>
              <div className="px-3 py-1.5 bg-black/30 border-b border-white/5 flex items-center justify-between text-[11px] text-slate-300">
                <span className="font-semibold truncate">{activeThread.customerName}</span>
                <span className="text-[10px] opacity-75 flex items-center gap-1">
                  {activeThread.status === 'human' ? (
                    <>
                      <UserCheck className="w-3 h-3 text-amber-400" /> Humano
                    </>
                  ) : (
                    <>
                      <Bot className="w-3 h-3 text-emerald-400" /> Bot Automático
                    </>
                  )}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {(activeThread.messages || []).map(m => {
                  const isCust = m.sender === 'customer';
                  return (
                    <div
                      key={m.id}
                      className={`flex ${isCust ? 'justify-start' : 'justify-end'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-xl px-3 py-1.5 text-xs ${
                          isCust ? panel.bubbleIn : panel.bubbleOut
                        }`}
                      >
                        <div className="text-[9px] opacity-75 font-semibold mb-0.5 flex items-center gap-1">
                          {isCust ? (
                            activeThread.customerName
                          ) : m.sender === 'bot' ? (
                            <>
                              <Bot className="w-2.5 h-2.5" /> Bot IA
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-2.5 h-2.5" /> Você
                            </>
                          )}
                        </div>
                        <div className="whitespace-pre-wrap leading-snug">{m.text}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSend}
                className="p-2 bg-slate-900/90 border-t border-slate-800 flex gap-1.5"
              >
                <input
                  value={reply}
                  onChange={e => setReply(e.target.value)}
                  placeholder={`Responder em ${panel.title}...`}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!reply.trim()}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-4 text-center text-xs text-slate-500">
              <p>Aguardando conversas em {panel.title}.</p>
              <button
                type="button"
                onClick={() =>
                  onSimulateIncoming({
                    sessionId: `multi-${panel.channel}-demo`,
                    channel: panel.channel,
                    customerName: panel.sampleName,
                    text: panel.sampleMsg
                  })
                }
                className="mt-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
              >
                + Simular Conversa Agora
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MultiScreenMonitorView({
  db,
  onToggleBot,
  onOperatorReply,
  onSimulateIncoming
}) {
  const [expandedChannel, setExpandedChannel] = useState(null);

  const globalOn = db.settings?.globalAutoReply !== false;
  const autoMap = {
    whatsapp: db.channels?.whatsappQr?.autoReplyEnabled !== false && globalOn,
    instagram: db.channels?.instagram?.autoReplyEnabled !== false && globalOn,
    telegram: db.channels?.telegram?.autoReplyEnabled !== false && globalOn,
    widget: db.widget?.autoReplyEnabled !== false && globalOn
  };

  const visiblePanels = expandedChannel
    ? PANELS.filter(p => p.channel === expandedChannel)
    : PANELS;

  return (
    <div className="h-full flex flex-col overflow-hidden bg-slate-950 p-4 gap-3">
      {/* Topo da Central Multi-Telas */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-2 shrink-0">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
            <LayoutGrid className="w-5 h-5 text-emerald-400" /> Visão Multi-Telas Ao Vivo (WhatsApp + Instagram + Telegram + Site)
          </h1>
          <p className="text-xs text-slate-400">
            Acompanhe todas as 4 telas funcionando ao mesmo tempo, veja a IA respondendo sozinha e intervenha em qualquer janela quando quiser!
          </p>
        </div>

        <div className="flex items-center gap-2">
          {expandedChannel && (
            <button
              type="button"
              onClick={() => setExpandedChannel(null)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Voltar para Grade 4 Telas
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleBot('all', true)}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5" /> Ligar Todos no Automático
          </button>
        </div>
      </div>

      {/* Grade 2x2 das 4 Telas Ao Vivo */}
      <div
        className={`flex-1 overflow-y-auto grid gap-3.5 ${
          expandedChannel ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'
        }`}
      >
        {visiblePanels.map(panel => {
          const channelThreads = (db.inbox || []).filter(t => t.channel === panel.channel);
          return (
            <ChannelScreenCard
              key={panel.channel}
              panel={panel}
              threads={channelThreads}
              autoEnabled={autoMap[panel.channel]}
              expanded={expandedChannel === panel.channel}
              onToggleExpand={() =>
                setExpandedChannel(
                  expandedChannel === panel.channel ? null : panel.channel
                )
              }
              onToggleBot={onToggleBot}
              onOperatorReply={onOperatorReply}
              onSimulateIncoming={onSimulateIncoming}
            />
          );
        })}
      </div>
    </div>
  );
}

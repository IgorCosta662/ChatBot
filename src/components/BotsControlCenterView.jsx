import React, { useEffect, useState } from 'react';
import {
  Bot,
  Power,
  QrCode,
  CheckCircle2,
  Plus,
  Trash2,
  Send,
  Zap,
  RefreshCw,
  Instagram,
  Smartphone,
  Globe,
  MessageCircle,
  Settings2,
  LayoutGrid,
  Flame,
  Target,
  LogOut
} from 'lucide-react';

export default function BotsControlCenterView({
  db,
  telegramStatus,
  onToggleBot,
  onSaveChannels,
  onSaveQrConfig,
  onSimulateIncoming,
  onOpenInbox,
  onOpenWhatsAppScreen,
  onOpenMultiScreen,
  onSyncBootstrap
}) {
  const [waState, setWaState] = useState(
    db.whatsappQrState || { status: 'disconnected', qrDataUrl: null }
  );
  const [tgToken, setTgToken] = useState(db.channels?.telegram?.botToken || '');
  const [igForm, setIgForm] = useState(db.channels?.instagram || {});
  const [showIgApiConfig, setShowIgApiConfig] = useState(false);
  const [newTriggerKw, setNewTriggerKw] = useState('');
  const [newTriggerDm, setNewTriggerDm] = useState('');
  const [simFeedback, setSimFeedback] = useState('');

  // Atualiza status do QR Code do WhatsApp e logs em tempo real
  useEffect(() => {
    const poll = async () => {
      try {
        const r = await fetch('/api/whatsapp-qr/status');
        const d = await r.json();
        if (d.state) setWaState(d.state);
      } catch {}
    };
    poll();
    const t = setInterval(poll, 2500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    setIgForm(db.channels?.instagram || {});
    setTgToken(db.channels?.telegram?.botToken || '');
  }, [db.channels]);

  const globalOn = db.settings?.globalAutoReply !== false;
  const waAuto = db.channels?.whatsappQr?.autoReplyEnabled !== false && globalOn;
  const igAuto = db.channels?.instagram?.autoReplyEnabled !== false && globalOn;
  const tgAuto = db.channels?.telegram?.autoReplyEnabled !== false && globalOn;
  const widAuto = db.widget?.autoReplyEnabled !== false && globalOn;

  const activeCount = [waAuto, igAuto, tgAuto, widAuto].filter(Boolean).length;

  const startWaQr = async () => {
    setWaState(prev => ({ ...prev, status: 'connecting' }));
    const r = await fetch('/api/whatsapp-qr/connect', { method: 'POST' });
    const d = await r.json();
    if (d.state) setWaState(d.state);
  };

  const disconnectWaQr = async () => {
    setWaState({
      status: 'disconnected',
      qrDataUrl: null,
      meNumber: '',
      meName: '',
      syncedChatsCount: 0,
      lastError: null,
      connectedAt: null
    });
    const r = await fetch('/api/whatsapp-qr/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clearChats: true })
    });
    const d = await r.json();
    if (d.state) setWaState(d.state);
    if (d.bootstrap) onSyncBootstrap?.(d.bootstrap);
  };

  const handleSaveInstagram = async nextIg => {
    setIgForm(nextIg);
    await onSaveChannels({ ...db.channels, instagram: nextIg });
  };

  const addCommentTrigger = async () => {
    if (!newTriggerKw.trim() || !newTriggerDm.trim()) return;
    const nextTriggers = [
      ...(igForm.commentTriggers || []),
      {
        id: `ig-trg-${Date.now()}`,
        keyword: newTriggerKw.trim().toUpperCase(),
        publicReply: 'Te enviei todas as informações no seu Direct agora mesmo!',
        dmReply: newTriggerDm.trim()
      }
    ];
    setNewTriggerKw('');
    setNewTriggerDm('');
    await handleSaveInstagram({ ...igForm, commentTriggers: nextTriggers });
  };

  const removeCommentTrigger = async id => {
    const nextTriggers = (igForm.commentTriggers || []).filter(t => t.id !== id);
    await handleSaveInstagram({ ...igForm, commentTriggers: nextTriggers });
  };

  const quickSimulate = async (channel, customerName, text) => {
    setSimFeedback(`Testando resposta automática em ${channel.toUpperCase()}...`);
    const res = await onSimulateIncoming({
      sessionId: `auto-${channel}-${Date.now()}`,
      channel,
      customerName,
      text
    });
    if (res?.repliedByBot && res?.replyText) {
      setSimFeedback(
        `[${channel.toUpperCase()}] Bot respondeu sozinho: "${res.replyText.slice(0, 110)}..."`
      );
    } else {
      setSimFeedback(
        `[${channel.toUpperCase()}] Mensagem registrada no Inbox (resposta automática está pausada para este canal).`
      );
    }
  };

  const CHANNEL_TAG = {
    whatsapp: 'WhatsApp',
    instagram: 'Instagram',
    telegram: 'Telegram',
    widget: 'Site / ChatBot'
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-6xl mx-auto space-y-6">
      {/* BANNER MESTRE DE ACIONAMENTO AUTOMÁTICO */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-emerald-950/80 border border-indigo-500/30 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            {activeCount} DE 4 BOTS RESPONDENDO NO AUTOMÁTICO 24/7
          </div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <Bot className="w-7 h-7 text-indigo-400" /> Central de Acionamento de Bots Omnichannel
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Ligue ou pause com 1 clique seus bots de **WhatsApp, Instagram, Telegram e Site** para responderem clientes sozinhos usando sua IA + Base de Conhecimento! *(Você também pode comandá-los digitando `/bots` ou `/ligar-bots` direto no Chat Studio).*
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenMultiScreen}
            className="px-4 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition"
          >
            <LayoutGrid className="w-4 h-4" /> Abrir 4 Telas Ao Vivo
          </button>
          <button
            type="button"
            onClick={() => onToggleBot('all', true)}
            className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition"
          >
            <Zap className="w-4 h-4 fill-current" /> Ligar Todos no Automático
          </button>
          <button
            type="button"
            onClick={() => onToggleBot('all', false)}
            className="px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs sm:text-sm flex items-center gap-2 transition"
          >
            <Power className="w-4 h-4 text-rose-400" /> Pausar Todos
          </button>
        </div>
      </div>

      {simFeedback && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-center justify-between gap-3">
          <span>{simFeedback}</span>
          <button
            type="button"
            onClick={onOpenInbox}
            className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold shrink-0"
          >
            Ver no Inbox
          </button>
        </div>
      )}

      {/* GRADE DOS 4 BOTS: WHATSAPP, INSTAGRAM, TELEGRAM E CHATBOT SITE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. BOT DO WHATSAPP */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-bold text-base flex items-center gap-2">
                    Bot do WhatsApp
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        waAuto
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {waAuto ? 'AUTOMÁTICO ON' : 'PAUSADO'}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    {waState.status === 'connected'
                      ? `Aparelho conectado: +${waState.meNumber}`
                      : 'Conecte via QR Code (igual WhatsApp Web)'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleBot('whatsapp', !waAuto)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  waAuto
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {waAuto ? 'Ligado' : 'Ligar Bot'}
              </button>
            </div>

            {/* QR Code rápido embutido se estiver gerando */}
            {waState.status === 'qr_ready' && waState.qrDataUrl && (
              <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/40 flex items-center gap-4">
                <img
                  src={waState.qrDataUrl}
                  alt="QR WhatsApp"
                  className="w-28 h-28 rounded-lg bg-white p-1.5 shrink-0"
                />
                <div className="text-xs text-slate-300 space-y-1">
                  <div className="font-bold text-emerald-400">Escaneie com seu celular!</div>
                  <p className="text-[11px] text-slate-400">
                    WhatsApp &rarr; Aparelhos Conectados &rarr; Conectar um aparelho. Assim que ler, ele já começa a responder sozinho!
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div>
                <label className="text-[11px] text-slate-400">Modo de Resposta</label>
                <select
                  value={db.channels?.whatsappQr?.replyMode || 'all'}
                  onChange={e =>
                    onSaveQrConfig({
                      ...(db.channels?.whatsappQr || {}),
                      replyMode: e.target.value
                    })
                  }
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="all">Responder Todos</option>
                  <option value="keyword_prefix">Só c/ #bot (Seguro)</option>
                  <option value="whitelist">Apenas Lista VIP</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Agente Especialista</label>
                <select
                  value={db.channels?.whatsappQr?.personaId || 'sales-closer'}
                  onChange={e =>
                    onSaveQrConfig({
                      ...(db.channels?.whatsappQr || {}),
                      personaId: e.target.value
                    })
                  }
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                >
                  {(db.personas || []).map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {waState.status !== 'connected' ? (
                <button
                  type="button"
                  onClick={startWaQr}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5"
                >
                  <QrCode className="w-4 h-4" />
                  {waState.status === 'connecting' ? 'Gerando QR...' : 'Gerar QR Code WhatsApp'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenWhatsAppScreen}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  <CheckCircle2 className="w-4 h-4" /> Abrir Tela do WhatsApp Web
                </button>
              )}

              {(waState.status === 'connected' ||
                waState.status === 'qr_ready' ||
                waState.status === 'connecting') && (
                <button
                  type="button"
                  onClick={disconnectWaQr}
                  className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <LogOut className="w-3.5 h-3.5" /> Desconectar
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                quickSimulate(
                  'whatsapp',
                  'Lucas (WhatsApp)',
                  'Olá! Quais são os planos e preços?'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5 text-emerald-400" /> Simular Cliente WhatsApp
            </button>
          </div>
        </div>

        {/* 2. BOT DO INSTAGRAM (DIRECT + COMENTÁRIOS + STORIES!) */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500/20 via-rose-500/20 to-amber-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400">
                  <Instagram className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-bold text-base flex items-center gap-2">
                    Bot do Instagram
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        igAuto ? 'bg-pink-500/20 text-pink-300' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {igAuto ? 'AUTOMÁTICO ON' : 'PAUSADO'}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Direct Automático + Gatilhos de Comentários ("EU QUERO") + Stories
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleBot('instagram', !igAuto)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  igAuto
                    ? 'bg-pink-600 text-white shadow-md shadow-pink-600/25'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {igAuto ? 'Ligado' : 'Ligar Bot'}
              </button>
            </div>

            {/* Opções estilo ManyChat */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-800 flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-pink-400" /> Responder Comentários &rarr; DM
                </span>
                <input
                  type="checkbox"
                  checked={igForm.replyComments !== false}
                  onChange={e =>
                    handleSaveInstagram({ ...igForm, replyComments: e.target.checked })
                  }
                  className="accent-pink-500"
                />
              </label>
              <label className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-800 flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" /> Agradecer Menção no Story
                </span>
                <input
                  type="checkbox"
                  checked={igForm.replyStoryMentions !== false}
                  onChange={e =>
                    handleSaveInstagram({ ...igForm, replyStoryMentions: e.target.checked })
                  }
                  className="accent-pink-500"
                />
              </label>
            </div>

            {/* Gatilhos de Comentário do Instagram */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-pink-400" /> Gatilhos de Comentário no Post/Reels (Envia Direct sozinho):
                </span>
                <button
                  type="button"
                  onClick={() => setShowIgApiConfig(!showIgApiConfig)}
                  className="text-pink-400 hover:underline flex items-center gap-1"
                >
                  <Settings2 className="w-3 h-3" /> {showIgApiConfig ? 'Ocultar API' : 'Token/Webhook IG'}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(igForm.commentTriggers || []).map(trg => (
                  <span
                    key={trg.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-pink-500/10 border border-pink-500/30 text-[11px] text-pink-300"
                  >
                    <strong>"{trg.keyword}"</strong>
                    <button
                      type="button"
                      onClick={() => removeCommentTrigger(trg.id)}
                      className="hover:text-rose-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-1.5 pt-1">
                <input
                  value={newTriggerKw}
                  onChange={e => setNewTriggerKw(e.target.value)}
                  placeholder="Palavra (ex: LINK)"
                  className="w-32 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
                <input
                  value={newTriggerDm}
                  onChange={e => setNewTriggerDm(e.target.value)}
                  placeholder="Mensagem que o bot envia no Direct..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
                <button
                  type="button"
                  onClick={addCommentTrigger}
                  className="px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-xs"
                  title="Adicionar gatilho"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {showIgApiConfig && (
              <div className="p-3 rounded-xl bg-slate-950 border border-pink-500/30 space-y-2 text-xs">
                <div className="text-[11px] text-pink-300 font-mono">
                  Webhook Meta Instagram: /api/webhooks/instagram (Verify: {igForm.verifyToken})
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={igForm.username || ''}
                    onChange={e => setIgForm({ ...igForm, username: e.target.value })}
                    placeholder="@seu.perfil"
                    className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700"
                  />
                  <input
                    value={igForm.igAccountId || ''}
                    onChange={e => setIgForm({ ...igForm, igAccountId: e.target.value })}
                    placeholder="IG Account ID (Opcional)"
                    className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 font-mono"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={igForm.accessToken || ''}
                    onChange={e => setIgForm({ ...igForm, accessToken: e.target.value })}
                    placeholder="Instagram Graph Access Token (EAAG...)"
                    className="flex-1 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveInstagram(igForm)}
                    className="px-3 py-1.5 rounded bg-pink-600 text-white font-semibold"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                quickSimulate('instagram', '@julia.silva', 'EU QUERO saber mais!')
              }
              className="px-3 py-1.5 rounded-lg bg-pink-600/20 hover:bg-pink-600/30 border border-pink-500/30 text-pink-300 text-xs font-semibold flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Testar Comentário "EU QUERO"
            </button>
            <button
              type="button"
              onClick={() =>
                quickSimulate(
                  'instagram',
                  '@pedro.oficial',
                  'Oi no Direct! Vocês têm garantia de quantos dias?'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5 text-pink-400" /> Simular Direct (DM)
            </button>
          </div>
        </div>

        {/* 3. BOT DO TELEGRAM */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                  <MessageCircle className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-bold text-base flex items-center gap-2">
                    Bot do Telegram
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        tgAuto ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {tgAuto ? 'AUTOMÁTICO ON' : 'PAUSADO'}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    {telegramStatus?.running
                      ? `Conectado em tempo real: @${telegramStatus.botUsername}`
                      : 'Cole o Token do @BotFather abaixo para conectar'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleBot('telegram', !tgAuto)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  tgAuto
                    ? 'bg-sky-600 text-white shadow-md shadow-sky-600/25'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {tgAuto ? 'Ligado' : 'Ligar Bot'}
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="password"
                value={tgToken}
                onChange={e => setTgToken(e.target.value)}
                placeholder="Token do @BotFather (Ex: 123456789:ABCdef...)"
                className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() =>
                  onSaveChannels({
                    ...db.channels,
                    telegram: {
                      ...(db.channels?.telegram || {}),
                      enabled: true,
                      autoReplyEnabled: true,
                      botToken: tgToken
                    }
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
              >
                Conectar
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              Mensagens atendidas: <strong>{db.analytics?.byChannel?.telegram || 0}</strong>
            </span>
            <button
              type="button"
              onClick={() =>
                quickSimulate(
                  'telegram',
                  '@rafael_tg',
                  'Olá! Qual o horário de suporte e como funciona o plano Enterprise?'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5 text-sky-400" /> Simular Cliente Telegram
            </button>
          </div>
        </div>

        {/* 4. BOT DO CHATBOT & WIDGET DO SITE */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Globe className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-bold text-base flex items-center gap-2">
                    Bot do Site & ChatBot Web
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        widAuto
                          ? 'bg-indigo-500/20 text-indigo-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {widAuto ? 'AUTOMÁTICO ON' : 'PAUSADO'}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Responde visitantes do Widget flutuante e integrações API 24h por dia
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleBot('widget', !widAuto)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  widAuto
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {widAuto ? 'Ligado' : 'Ligar Bot'}
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Usa automaticamente sua <strong>Base de Conhecimento (RAG)</strong> para tirar dúvidas de planos, suporte e capturar e-mails/telefones para o CRM sem intervenção humana.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              Atendimentos no site: <strong>{db.analytics?.byChannel?.widget || 0}</strong>
            </span>
            <button
              type="button"
              onClick={() =>
                quickSimulate(
                  'widget',
                  'Fernanda (Site)',
                  'Oi! Quero testar grátis, meu email é fernanda@empresa.com.br'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5 text-indigo-400" /> Simular Visitante Site
            </button>
          </div>
        </div>
      </div>

      {/* LOG AO VIVO DE RESPOSTAS AUTOMÁTICAS DOS BOTS */}
      <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-emerald-400" /> Registro em Tempo Real das Respostas Automáticas
          </h3>
          <span className="text-[11px] text-slate-400">
            Últimas interações respondidas sozinhas pelos seus bots
          </span>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {(db.botLogs || []).map(log => (
            <div
              key={log.id}
              className="p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-indigo-300">
                  {CHANNEL_TAG[log.channel] || log.channel} • {log.customerName}
                </span>
                <span className="text-slate-500">
                  {new Date(log.createdAt).toLocaleTimeString('pt-BR')}
                </span>
              </div>
              <div className="text-slate-400">
                <strong>Cliente:</strong> {log.incomingText}
              </div>
              <div className="text-emerald-300 flex items-start gap-1.5">
                <Bot className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>
                  <strong>Resposta Automática:</strong> {log.botReply}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

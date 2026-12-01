import React, { useEffect, useRef, useState } from 'react';
import {
  Smartphone,
  QrCode,
  LogOut,
  Send,
  RefreshCw,
  Search,
  Settings2,
  Plus,
  Bot,
  UserCheck,
  Power,
  X,
  MessageCircle,
  CheckCheck,
  AlertTriangle
} from 'lucide-react';

export default function WhatsAppManagerView({
  db,
  onSaveQrConfig,
  onOperatorReply,
  onChangeThreadStatus,
  onToggleBot,
  onSimulateIncoming,
  onRefreshInbox,
  onSyncBootstrap
}) {
  const [waState, setWaState] = useState(
    db.whatsappQrState || { status: 'disconnected', qrDataUrl: null }
  );
  const [cfg, setCfg] = useState(
    db.channels?.whatsappQr || {
      autoReplyEnabled: true,
      ignoreGroups: true,
      replyMode: 'all',
      triggerKeyword: '#bot',
      allowedNumbers: '',
      blockedNumbers: '',
      personaId: 'sales-closer',
      typingDelayMs: 1200
    }
  );

  const [selectedThreadId, setSelectedThreadId] = useState(null);
  const [searchChat, setSearchChat] = useState('');
  const [chatFilter, setChatFilter] = useState('all'); // 'all' | 'private' | 'groups'
  const [msgInput, setMsgInput] = useState('');
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [newFirstMsg, setNewFirstMsg] = useState('Olá! Tudo bem?');
  const [feedback, setFeedback] = useState('');
  const [disconnecting, setDisconnecting] = useState(false);
  const disconnectingRef = useRef(false);
  const messagesEndRef = useRef(null);

  const pollStatus = async () => {
    if (disconnectingRef.current) return;
    try {
      const r = await fetch('/api/whatsapp-qr/status');
      const data = await r.json();
      if (data.state && !disconnectingRef.current) setWaState(data.state);
    } catch {}
  };

  useEffect(() => {
    pollStatus();
    const timer = setInterval(() => {
      if (!disconnectingRef.current) {
        pollStatus();
        onRefreshInbox?.();
      }
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  // Filtra todas as conversas do canal WhatsApp
  const waThreads = (db.inbox || []).filter(t => t.channel === 'whatsapp');

  const filteredThreads = waThreads.filter(t => {
    if (chatFilter === 'private' && t.isGroup) return false;
    if (chatFilter === 'groups' && !t.isGroup) return false;
    if (!searchChat.trim()) return true;
    const q = searchChat.toLowerCase();
    return (
      (t.customerName || '').toLowerCase().includes(q) ||
      (t.customerContact || '').toLowerCase().includes(q) ||
      (t.messages || []).some(m => (m.text || '').toLowerCase().includes(q))
    );
  });

  const activeThread =
    filteredThreads.find(t => t.id === selectedThreadId) ||
    waThreads.find(t => t.id === selectedThreadId) ||
    filteredThreads[0] ||
    null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.id, activeThread?.messages?.length]);

  const isConnected = waState.status === 'connected';
  const isQrReady = waState.status === 'qr_ready' && waState.qrDataUrl;
  const isConnecting = waState.status === 'connecting';
  const autoOn =
    db.channels?.whatsappQr?.autoReplyEnabled !== false &&
    db.settings?.globalAutoReply !== false;

  const handleConnect = async () => {
    disconnectingRef.current = false;
    setWaState(prev => ({ ...prev, status: 'connecting', lastError: null }));
    const r = await fetch('/api/whatsapp-qr/connect', { method: 'POST' });
    const data = await r.json();
    if (data.state) setWaState(data.state);
  };

  const handleLogout = async () => {
    if (disconnecting) return;
    disconnectingRef.current = true;
    setDisconnecting(true);
    setSelectedThreadId(null);
    setWaState({
      status: 'disconnected',
      qrDataUrl: null,
      meNumber: '',
      meName: '',
      syncedChatsCount: 0,
      lastError: null,
      connectedAt: null
    });

    try {
      const r = await fetch('/api/whatsapp-qr/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clearChats: true })
      });
      const data = await r.json();
      if (data.state) setWaState(data.state);
      if (data.bootstrap) {
        onSyncBootstrap?.(data.bootstrap);
      } else {
        onRefreshInbox?.();
      }
    } catch {
      onRefreshInbox?.();
    } finally {
      setTimeout(() => {
        disconnectingRef.current = false;
        setDisconnecting(false);
      }, 600);
    }
  };

  const handleSendInChat = async e => {
    e.preventDefault();
    if (!msgInput.trim() || !activeThread) return;
    const txt = msgInput;
    setMsgInput('');
    await onOperatorReply(activeThread.id, txt);
  };

  const handleStartNewChat = async e => {
    e.preventDefault();
    if (!newPhone.trim() || !newFirstMsg.trim()) return;
    if (isConnected) {
      const r = await fetch('/api/whatsapp-qr/send-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: newPhone, text: newFirstMsg })
      });
      const data = await r.json();
      if (r.ok && data.jid) {
        setSelectedThreadId(`waqr-${data.jid}`);
        setShowNewChatModal(false);
        setNewPhone('');
        onRefreshInbox?.();
      } else {
        setFeedback(data.error || 'Erro ao enviar');
      }
    } else {
      // Se não estiver conectado no celular ainda, cria uma conversa simulada ao vivo para testar a tela!
      const sim = await onSimulateIncoming({
        sessionId: `waqr-sim-${newPhone.replace(/\D/g, '') || Date.now()}`,
        channel: 'whatsapp',
        customerName: `Contato +${newPhone}`,
        text: newFirstMsg
      });
      if (sim?.thread?.id) setSelectedThreadId(sim.thread.id);
      setShowNewChatModal(false);
    }
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-[#0b141a] text-slate-100">
      {/* BARRA SUPERIOR ESTILO WHATSAPP WEB PRO */}
      <header className="h-14 px-4 bg-[#202c33] border-b border-[#2a3942] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#00a884] flex items-center justify-center text-white font-bold shadow">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm flex items-center gap-2">
              WhatsApp Web Integrado
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                  isConnected
                    ? 'bg-[#00a884]/20 text-[#00a884] border border-[#00a884]/40'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-[#00a884]' : 'bg-amber-400'}`} />
                {isConnected ? `ONLINE +${waState.meNumber}` : 'CONECTAR APARELHO'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {isConnected
                ? `${waThreads.length} conversa(s) visíveis na tela • Sincronização em tempo real`
                : 'Conecte o QR Code ou simule clientes para visualizar as conversas abaixo'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Chave Liga/Desliga do Robô Automático no WhatsApp */}
          <button
            type="button"
            onClick={() => onToggleBot?.('whatsapp', !autoOn)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              autoOn
                ? 'bg-[#00a884] text-slate-950 shadow-md shadow-[#00a884]/20'
                : 'bg-[#2a3942] text-slate-300'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {autoOn ? 'Robô Automático: LIGADO' : 'Robô Pausado'}
          </button>

          <button
            type="button"
            onClick={() => setShowNewChatModal(!showNewChatModal)}
            className="px-3 py-1.5 rounded-xl bg-[#2a3942] hover:bg-[#374852] text-xs font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 text-[#00a884]" /> Nova Conversa
          </button>

          <button
            type="button"
            onClick={async () => {
              const res = await onSimulateIncoming({
                sessionId: `waqr-demo-${Date.now().toString().slice(-4)}`,
                channel: 'whatsapp',
                customerName: 'Cliente WhatsApp Demo',
                text: 'Olá! Quais são os planos e como faço para pagar no PIX?'
              });
              if (res?.thread?.id) setSelectedThreadId(res.thread.id);
            }}
            className="hidden md:flex px-3 py-1.5 rounded-xl bg-[#2a3942] hover:bg-[#374852] text-xs font-semibold items-center gap-1.5 text-emerald-300"
            title="Testar chegada de mensagem agora na tela"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Testar Conversa
          </button>

          <button
            type="button"
            onClick={() => setShowSettingsDrawer(!showSettingsDrawer)}
            className={`p-2 rounded-xl transition ${
              showSettingsDrawer ? 'bg-[#00a884] text-slate-950' : 'bg-[#2a3942] text-slate-300 hover:bg-[#374852]'
            }`}
            title="Configurar Filtros de Segurança e Persona do WhatsApp"
          >
            <Settings2 className="w-4 h-4" />
          </button>

          {(isConnected || isQrReady || isConnecting || waThreads.length > 0) && (
            <button
              type="button"
              disabled={disconnecting}
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 text-xs font-bold flex items-center gap-1.5 transition"
              title="Desconectar aparelho e limpar conversas da tela"
            >
              <LogOut className="w-3.5 h-3.5" />
              {disconnecting
                ? 'Saindo...'
                : isConnected
                ? 'Desconectar'
                : isQrReady || isConnecting
                ? 'Cancelar QR'
                : 'Limpar Tela'}
            </button>
          )}
        </div>
      </header>

      {/* DRAWER RETRÁTIL DE REGRAS/SEGURANÇA DO WHATSAPP */}
      {showSettingsDrawer && (
        <div className="px-5 py-4 bg-[#182229] border-b border-[#2a3942] grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="text-slate-400">Quem o Robô responde?</label>
            <select
              value={cfg.replyMode || 'all'}
              onChange={e => setCfg({ ...cfg, replyMode: e.target.value })}
              className="w-full mt-1 px-2.5 py-2 rounded-lg bg-[#0b141a] border border-[#2a3942]"
            >
              <option value="all">Todos os Contatos Privados</option>
              <option value="keyword_prefix">Só com Palavra-Chave (#bot)</option>
              <option value="whitelist">Apenas Lista VIP</option>
            </select>
          </div>
          <div>
            <label className="text-slate-400">Agente IA do WhatsApp</label>
            <select
              value={cfg.personaId || 'sales-closer'}
              onChange={e => setCfg({ ...cfg, personaId: e.target.value })}
              className="w-full mt-1 px-2.5 py-2 rounded-lg bg-[#0b141a] border border-[#2a3942]"
            >
              {(db.personas || []).map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-slate-400">Palavra-Gatilho / Números Bloqueados</label>
            <input
              value={cfg.replyMode === 'keyword_prefix' ? cfg.triggerKeyword : cfg.blockedNumbers}
              onChange={e =>
                cfg.replyMode === 'keyword_prefix'
                  ? setCfg({ ...cfg, triggerKeyword: e.target.value })
                  : setCfg({ ...cfg, blockedNumbers: e.target.value })
              }
              placeholder={cfg.replyMode === 'keyword_prefix' ? '#bot' : 'Ex: 5511911112222'}
              className="w-full mt-1 px-2.5 py-2 rounded-lg bg-[#0b141a] border border-[#2a3942] font-mono"
            />
          </div>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-1.5 pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.ignoreGroups !== false}
                onChange={e => setCfg({ ...cfg, ignoreGroups: e.target.checked })}
                className="accent-[#00a884]"
              />
              <span>Ignorar Grupos na IA</span>
            </label>
            <button
              type="button"
              onClick={async () => {
                await onSaveQrConfig(cfg);
                setShowSettingsDrawer(false);
              }}
              className="ml-auto px-4 py-2 rounded-lg bg-[#00a884] text-slate-950 font-bold"
            >
              Salvar
            </button>
          </div>
        </div>
      )}

      {/* MODAL NOVA CONVERSA */}
      {showNewChatModal && (
        <form
          onSubmit={handleStartNewChat}
          className="px-5 py-3 bg-[#182229] border-b border-[#00a884]/40 flex flex-wrap items-center gap-2 text-xs"
        >
          <span className="font-bold text-[#00a884] flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5" /> Iniciar Conversa:
          </span>
          <input
            value={newPhone}
            onChange={e => setNewPhone(e.target.value)}
            placeholder="DDI+DDD+Número (Ex: 5511999998888)"
            className="w-60 px-3 py-1.5 rounded-lg bg-[#0b141a] border border-[#2a3942] font-mono"
          />
          <input
            value={newFirstMsg}
            onChange={e => setNewFirstMsg(e.target.value)}
            placeholder="Primeira mensagem..."
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[#0b141a] border border-[#2a3942]"
          />
          <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#00a884] text-slate-950 font-bold">
            Enviar
          </button>
          <button type="button" onClick={() => setShowNewChatModal(false)} className="p-1 text-slate-400">
            <X className="w-4 h-4" />
          </button>
          {feedback && <span className="text-amber-300">{feedback}</span>}
        </form>
      )}

      {/* CORPO PRINCIPAL DIVIDIDO ESTILO WHATSAPP WEB */}
      <div className="flex-1 flex overflow-hidden">
        {/* COLUNA ESQUERDA: LISTA DE CONVERSAS DO WHATSAPP */}
        <aside className="w-80 sm:w-96 border-r border-[#2a3942] bg-[#111b21] flex flex-col shrink-0">
          {/* Card compacto de conexão QR se ainda não estiver conectado */}
          {!isConnected && (
            <div className="p-3.5 m-2.5 rounded-2xl bg-[#202c33] border border-[#00a884]/40 text-center space-y-2.5">
              {isQrReady ? (
                <>
                  <div className="text-xs font-bold text-[#00a884] flex items-center justify-center gap-1.5">
                    <QrCode className="w-4 h-4" /> Escaneie com seu WhatsApp para abrir seus chats reais aqui!
                  </div>
                  <img
                    src={waState.qrDataUrl}
                    alt="QR Code WhatsApp"
                    className="w-44 h-44 mx-auto rounded-xl bg-white p-2 shadow-lg"
                  />
                  <p className="text-[11px] text-slate-400">
                    WhatsApp &rarr; Aparelhos Conectados &rarr; Conectar Aparelho
                  </p>
                </>
              ) : isConnecting ? (
                <div className="py-4 flex flex-col items-center gap-2 text-xs text-slate-300">
                  <RefreshCw className="w-6 h-6 text-[#00a884] animate-spin" />
                  <span>Gerando QR Code do WhatsApp...</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-slate-300">
                    Conecte seu aparelho para carregar suas conversas reais na lista abaixo!
                  </p>
                  <button
                    type="button"
                    onClick={handleConnect}
                    className="w-full py-2 rounded-xl bg-[#00a884] hover:bg-[#06cf9c] text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
                  >
                    <QrCode className="w-4 h-4" /> Gerar QR Code do WhatsApp
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Busca e Filtros de Conversas */}
          <div className="p-2.5 space-y-2 border-b border-[#222d34]">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={searchChat}
                onChange={e => setSearchChat(e.target.value)}
                placeholder="Pesquisar ou começar uma nova conversa"
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#202c33] text-xs text-slate-100 placeholder-slate-400 focus:outline-none"
              />
            </div>
            <div className="flex gap-1.5 text-[11px]">
              {[
                { id: 'all', label: `Tudo (${waThreads.length})` },
                { id: 'private', label: 'Privadas' },
                { id: 'groups', label: 'Grupos' }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setChatFilter(f.id)}
                  className={`px-2.5 py-1 rounded-full font-medium transition ${
                    chatFilter === f.id
                      ? 'bg-[#00a884]/25 text-[#00a884]'
                      : 'bg-[#202c33] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Lista de Chats */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#222d34]">
            {filteredThreads.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                <p>Nenhuma conversa do WhatsApp exibida ainda.</p>
                <p className="text-[11px]">
                  Assim que escanear o QR Code (ou clicar em <strong>"Testar Conversa"</strong> no topo), os contatos aparecem aqui igual ao WhatsApp Web!
                </p>
              </div>
            ) : (
              filteredThreads.map(t => {
                const isSel = t.id === activeThread?.id;
                const lastMsg = t.messages?.[t.messages.length - 1];
                const initials = (t.customerName || 'WA').slice(0, 2).toUpperCase();
                return (
                  <div
                    key={t.id}
                    onClick={() => {
                      setSelectedThreadId(t.id);
                      if (t.unread) onChangeThreadStatus?.(t.id, { unread: 0 });
                    }}
                    className={`px-3.5 py-3 flex items-center gap-3 cursor-pointer transition ${
                      isSel ? 'bg-[#2a3942]' : 'hover:bg-[#202c33]'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#00a884] to-teal-700 flex items-center justify-center text-white font-bold text-xs shrink-0">
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-sm text-slate-100 truncate">
                          {t.customerName}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {t.updatedAt
                            ? new Date(t.updatedAt).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-slate-400 truncate flex items-center gap-1">
                          {lastMsg ? (
                            <>
                              {lastMsg.sender !== 'customer' && (
                                <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb] shrink-0" />
                              )}
                              <span className="truncate">{lastMsg.text}</span>
                            </>
                          ) : (
                            'Conversa sincronizada'
                          )}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                              t.status === 'human'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-[#00a884]/20 text-[#00a884]'
                            }`}
                          >
                            {t.status === 'human' ? 'HUMANO' : 'BOT IA'}
                          </span>
                          {t.unread > 0 && (
                            <span className="w-5 h-5 rounded-full bg-[#00a884] text-slate-950 text-[10px] font-extrabold flex items-center justify-center">
                              {t.unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* COLUNA DIREITA: JANELA DE CONVERSA ESTILO WHATSAPP WEB */}
        {activeThread ? (
          <section className="flex-1 flex flex-col bg-[#0b141a] overflow-hidden">
            {/* Topo da Conversa */}
            <div className="h-14 px-5 bg-[#202c33] border-b border-[#2a3942] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#00a884] flex items-center justify-center font-bold text-xs text-slate-950">
                  {(activeThread.customerName || 'WA').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-sm">{activeThread.customerName}</div>
                  <div className="text-[11px] text-slate-400">
                    {activeThread.customerContact}
                    {activeThread.sentimentLabel ? ` • ${activeThread.sentimentLabel}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {activeThread.status !== 'human' ? (
                  <button
                    type="button"
                    onClick={() => onChangeThreadStatus?.(activeThread.id, { status: 'human' })}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Assumir Humano
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onChangeThreadStatus?.(activeThread.id, { status: 'bot' })}
                    className="px-3 py-1.5 rounded-lg bg-[#00a884]/20 hover:bg-[#00a884]/30 border border-[#00a884]/40 text-[#00a884] text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Bot className="w-3.5 h-3.5" /> Ativar Bot nesta Conversa
                  </button>
                )}
              </div>
            </div>

            {/* Balões de Mensagem estilo WhatsApp */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-2.5 bg-[radial-gradient(#1f2c34_1px,transparent_1px)] [background-size:20px_20px]">
              {(activeThread.messages || []).map(m => {
                const isCustomer = m.sender === 'customer';
                const isBot = m.sender === 'bot';
                return (
                  <div
                    key={m.id}
                    className={`flex ${isCustomer ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[76%] rounded-xl px-3.5 py-2 text-sm shadow ${
                        isCustomer
                          ? 'bg-[#202c33] text-slate-100 rounded-tl-none'
                          : 'bg-[#005c4b] text-white rounded-tr-none'
                      }`}
                    >
                      <div className="text-[10px] font-semibold opacity-75 mb-0.5 flex items-center justify-between gap-4">
                        <span className="flex items-center gap-1">
                          {isCustomer ? (
                            activeThread.customerName
                          ) : isBot ? (
                            <>
                              <Bot className="w-3 h-3" /> Respondido pelo Bot IA
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3 h-3" /> Você / Atendente
                            </>
                          )}
                        </span>
                      </div>
                      <div className="whitespace-pre-wrap leading-relaxed text-[13.5px]">
                        {m.text}
                      </div>
                      <div className="text-[10px] text-right opacity-65 mt-1 flex items-center justify-end gap-1">
                        <span>
                          {m.createdAt
                            ? new Date(m.createdAt).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : ''}
                        </span>
                        {!isCustomer && <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Barra de Digitação estilo WhatsApp Web */}
            <form
              onSubmit={handleSendInChat}
              className="p-3 bg-[#202c33] border-t border-[#2a3942] flex items-center gap-2.5"
            >
              <input
                value={msgInput}
                onChange={e => setMsgInput(e.target.value)}
                placeholder="Digite uma mensagem para enviar direto no WhatsApp..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#2a3942] text-sm text-white placeholder-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!msgInput.trim()}
                className="p-3 rounded-full bg-[#00a884] hover:bg-[#06cf9c] disabled:opacity-40 text-slate-950 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </section>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#222e35] border-b-4 border-[#00a884]">
            <Smartphone className="w-16 h-16 text-[#00a884] mb-4 opacity-80" />
            <h2 className="text-xl font-bold text-slate-100">Tela do WhatsApp Web no OmniBot</h2>
            <p className="text-xs text-slate-400 max-w-md mt-2 leading-relaxed">
              Escaneie o QR Code na coluna esquerda para carregar suas conversas reais do celular aqui mesmo, ou clique em <strong>"Testar Conversa"</strong> no topo para visualizar o funcionamento ao vivo!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

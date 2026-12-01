import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Search,
  FolderPlus,
  Folder,
  Pin,
  Trash2,
  Send,
  Paperclip,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Download,
  RefreshCw,
  Copy,
  Check,
  Sparkles,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  FileText,
  X,
  Edit3,
  Bot,
  Power,
  Building2,
  AlertTriangle,
  Zap,
  DollarSign,
  GitFork,
  Smartphone,
  Instagram,
  MessageCircle,
  Globe,
  Printer,
  FileJson
} from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer.jsx';
import CanvasPanel from './CanvasPanel.jsx';
import IconAvatar from './IconAvatar.jsx';
import { exportConversation } from '../utils/exportChat.js';

const PROVIDER_LABELS = {
  local: 'Motor Local Inteligente (Offline)',
  gemini: 'Google Gemini',
  openai: 'OpenAI GPT',
  groq: 'Groq (Ultra-rápido)',
  anthropic: 'Anthropic Claude',
  ollama: 'Ollama (PC Local)'
};

export default function ChatStudioView({
  db,
  activeConvId,
  setActiveConvId,
  onCreateConversation,
  onUpdateConversation,
  onDeleteConversation,
  onCreateFolder,
  onDeleteFolder,
  onSendMessage,
  sending,
  errorBanner,
  setErrorBanner,
  onToggleBot,
  onOpenBotsCenter,
  onOpenCompanySettings
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showBotsQuickMenu, setShowBotsQuickMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('all');
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [useRag, setUseRag] = useState(db.settings?.useKnowledgeBase !== false);
  const [autoSpeak, setAutoSpeak] = useState(Boolean(db.settings?.autoSpeak));
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [listening, setListening] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [canvasArtifact, setCanvasArtifact] = useState(null);
  const [editingTitleId, setEditingTitleId] = useState(null);
  const [editingTitleVal, setEditingTitleVal] = useState('');

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  const conversations = db.conversations || [];
  const activeConv =
    conversations.find(c => c.id === activeConvId) || conversations[0] || null;

  const activeProvider = activeConv?.provider || db.settings.activeProvider || 'local';
  const providerModels =
    db.settings.providers?.[activeProvider]?.models || ['omnibot-smart-v1'];
  const activeModel =
    activeConv?.model && providerModels.includes(activeConv.model)
      ? activeConv.model
      : db.settings.providers?.[activeProvider]?.defaultModel || providerModels[0];

  const activePersona =
    db.personas.find(p => p.id === (activeConv?.personaId || 'omnibot')) ||
    db.personas[0];

  // Auto-scroll no chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages?.length, sending]);

  // Filtra comandos rápidos "/" quando o usuário digita "/"
  const slashMatches =
    input.startsWith('/') && !input.includes(' ')
      ? (db.prompts || []).filter(
          p =>
            p.command.toLowerCase().includes(input.toLowerCase()) ||
            p.title.toLowerCase().includes(input.slice(1).toLowerCase())
        )
      : [];

  // Filtragem de conversas na barra lateral
  const filteredConvs = conversations.filter(c => {
    if (selectedFolder !== 'all' && c.folderId !== selectedFolder) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const inTitle = (c.title || '').toLowerCase().includes(q);
    const inMsgs = (c.messages || []).some(m => (m.content || '').toLowerCase().includes(q));
    return inTitle || inMsgs;
  });

  // Leitura em Voz Alta (Web Speech Synthesis TTS)
  const speakText = (msgId, rawMarkdown) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (speakingMsgId === msgId) {
      setSpeakingMsgId(null);
      return;
    }
    const clean = rawMarkdown
      .replace(/```[\s\S]*?```/g, ' Bloco de código exibido na tela. ')
      .replace(/[#>*_`~|-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'pt-BR';
    utter.rate = db.settings?.voiceRate || 1.05;
    utter.onend = () => setSpeakingMsgId(null);
    utter.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utter);
  };

  // Reconhecimento de Voz por Microfone (STT)
  const toggleMicrophone = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorBanner('Seu navegador não suporta ditado por voz nativo. Recomendamos Chrome ou Edge.');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'pt-BR';
    rec.interimResults = true;
    rec.continuous = false;

    let baseText = input ? input + ' ' : '';
    rec.onstart = () => setListening(true);
    rec.onresult = event => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInput(baseText + transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
  };

  // Upload de arquivos (PDF, TXT, CSV, Imagens)
  const handleFilesSelected = async fileList => {
    const files = Array.from(fileList || []);
    const converted = await Promise.all(
      files.map(
        file =>
          new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve({
                name: file.name,
                mimeType: file.type || 'text/plain',
                size: file.size,
                base64Data: reader.result
              });
            };
            reader.readAsDataURL(file);
          })
      )
    );
    setAttachments(prev => [...prev, ...converted]);
  };

  const handlePaste = e => {
    const items = e.clipboardData?.items || [];
    const files = [];
    for (const item of items) {
      if (item.kind === 'file') {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) {
      handleFilesSelected(files);
    }
  };

  const handleSubmit = async e => {
    e?.preventDefault();
    if ((!input.trim() && attachments.length === 0) || sending) return;

    const textToSend = input;
    const attsToSend = attachments;
    setInput('');
    setAttachments([]);

    const result = await onSendMessage({
      conversationId: activeConv?.id,
      content: textToSend,
      provider: activeProvider,
      model: activeModel,
      personaId: activePersona?.id,
      useKnowledgeBase: useRag,
      attachments: attsToSend
    });

    if (autoSpeak && result?.assistantMessage?.content) {
      speakText(result.assistantMessage.id, result.assistantMessage.content);
    }
  };

  const handleRegenerate = async msgId => {
    if (!activeConv || sending) return;
    await onSendMessage({
      conversationId: activeConv.id,
      provider: activeProvider,
      model: activeModel,
      personaId: activePersona?.id,
      useKnowledgeBase: useRag,
      regenerateFromMessageId: msgId
    });
  };

  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* SIDEBAR DE CONVERSAS & PASTAS */}
      {sidebarOpen && (
        <aside className="w-72 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 flex flex-col h-full">
          <div className="p-3 space-y-2.5 border-b border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onCreateConversation({ folderId: selectedFolder === 'all' ? null : selectedFolder })}
              className="w-full py-2.5 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition"
            >
              <Plus className="w-4 h-4" /> Nova Conversa
            </button>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar conversas e mensagens..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Pastas */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              <span>Pastas</span>
              <button
                type="button"
                onClick={() => setShowFolderInput(!showFolderInput)}
                className="hover:text-indigo-400"
                title="Criar pasta"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>

            {showFolderInput && (
              <div className="flex gap-1 mb-2">
                <input
                  value={newFolderName}
                  onChange={e => setNewFolderName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && newFolderName.trim()) {
                      onCreateFolder(newFolderName.trim());
                      setNewFolderName('');
                      setShowFolderInput(false);
                    }
                  }}
                  placeholder="Nome da pasta..."
                  className="flex-1 px-2 py-1 text-xs rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newFolderName.trim()) {
                      onCreateFolder(newFolderName.trim());
                      setNewFolderName('');
                      setShowFolderInput(false);
                    }
                  }}
                  className="px-2 py-1 text-xs rounded bg-indigo-600 text-white"
                >
                  OK
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setSelectedFolder('all')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  selectedFolder === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                Todas ({conversations.length})
              </button>
              {(db.folders || []).map(f => (
                <div key={f.id} className="group inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => setSelectedFolder(f.id)}
                    className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition ${
                      selectedFolder === f.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Folder className="w-3 h-3" />
                    <span className="truncate max-w-[95px]">{f.name}</span>
                  </button>
                  {selectedFolder === f.id && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteFolder(f.id);
                        setSelectedFolder('all');
                      }}
                      className="ml-0.5 p-1 text-rose-400 hover:text-rose-500"
                      title="Excluir pasta"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Lista de Conversas */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {[...filteredConvs]
              .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
              .map(c => {
                const isActive = c.id === activeConv?.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => setActiveConvId(c.id)}
                    className={`group rounded-xl px-3 py-2.5 cursor-pointer transition border ${
                      isActive
                        ? 'bg-indigo-600/15 border-indigo-500/40 text-indigo-600 dark:text-indigo-200'
                        : 'border-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      {editingTitleId === c.id ? (
                        <input
                          autoFocus
                          value={editingTitleVal}
                          onChange={e => setEditingTitleVal(e.target.value)}
                          onBlur={() => {
                            onUpdateConversation(c.id, { title: editingTitleVal || c.title });
                            setEditingTitleId(null);
                          }}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              onUpdateConversation(c.id, { title: editingTitleVal || c.title });
                              setEditingTitleId(null);
                            }
                          }}
                          onClick={e => e.stopPropagation()}
                          className="w-full text-xs px-1.5 py-0.5 rounded bg-slate-950 text-white border border-indigo-500"
                        />
                      ) : (
                        <span className="text-xs font-medium truncate flex-1 flex items-center gap-1.5">
                          {c.pinned && <Pin className="w-3 h-3 text-indigo-400 shrink-0" />}
                          <span className="truncate">{c.title}</span>
                        </span>
                      )}

                      <div
                        className="hidden group-hover:flex items-center gap-1 shrink-0"
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTitleId(c.id);
                            setEditingTitleVal(c.title);
                          }}
                          className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700"
                          title="Renomear"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateConversation(c.id, { pinned: !c.pinned })}
                          className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700"
                          title="Fixar"
                        >
                          <Pin className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteConversation(c.id)}
                          className="p-1 rounded hover:bg-rose-500/20 text-rose-400"
                          title="Excluir"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                      <span>{c.messages?.length || 0} msgs</span>
                      <select
                        value={c.folderId || ''}
                        onClick={e => e.stopPropagation()}
                        onChange={e =>
                          onUpdateConversation(c.id, { folderId: e.target.value || null })
                        }
                        className="bg-transparent text-[10px] text-slate-400 hover:text-indigo-400 focus:outline-none cursor-pointer"
                      >
                        <option value="" className="bg-slate-900">Sem pasta</option>
                        {(db.folders || []).map(f => (
                          <option key={f.id} value={f.id} className="bg-slate-900">
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
          </div>
        </aside>
      )}

      {/* ÁREA PRINCIPAL DO CHAT */}
      <div className="flex-1 flex flex-col h-full min-w-0 bg-white dark:bg-slate-950">
        {/* TOP HEADER DO CHAT */}
        <header className="h-14 px-3 sm:px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-white/80 dark:bg-slate-950/80 backdrop-blur">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              title="Alternar barra de conversas"
            >
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>

            {/* Badge Dinâmico do Nome da Empresa */}
            <button
              type="button"
              onClick={() => onOpenCompanySettings?.()}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold transition"
              title="Clique para alterar o Nome da Empresa e Atendente Virtual"
            >
              <Building2 className="w-3.5 h-3.5" /> {db.settings?.companyName || 'Sua Empresa'}
            </button>

            {/* Seletor de Persona */}
            <select
              value={activePersona?.id || 'omnibot'}
              onChange={e =>
                activeConv && onUpdateConversation(activeConv.id, { personaId: e.target.value })
              }
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-indigo-500"
              title="Agente / Persona Ativa"
            >
              {(db.personas || []).map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            {/* Seletor de Provedor de IA */}
            <select
              value={activeProvider}
              onChange={e => {
                const nextProv = e.target.value;
                const nextModel = db.settings.providers?.[nextProv]?.defaultModel || '';
                if (activeConv) {
                  onUpdateConversation(activeConv.id, { provider: nextProv, model: nextModel });
                }
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-indigo-500"
              title="Provedor de IA"
            >
              {Object.entries(PROVIDER_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            {/* Seletor de Modelo */}
            <select
              value={activeModel}
              onChange={e =>
                activeConv && onUpdateConversation(activeConv.id, { model: e.target.value })
              }
              className="hidden md:block px-2.5 py-1.5 rounded-lg text-xs font-mono bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-indigo-500"
              title="Modelo"
            >
              {providerModels.map(m => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Controles Rápidos Direita */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Acionador Direto de Bots pelo Chat Studio */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowBotsQuickMenu(!showBotsQuickMenu)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border bg-indigo-600/15 border-indigo-500/40 text-indigo-400 hover:bg-indigo-600/25 transition"
                title="Acionar Bots (WhatsApp, Instagram, Telegram, Site) direto daqui"
              >
                <Bot className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Acionar Bots</span>
              </button>

              {showBotsQuickMenu && (
                <div
                  onMouseLeave={() => setShowBotsQuickMenu(false)}
                  className="absolute right-0 mt-1.5 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-3 z-40 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                    <span className="font-bold text-indigo-400 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5" /> Acionamento Rápido de Bots
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleBot?.('all', true);
                      }}
                      className="px-2 py-0.5 rounded bg-emerald-600 text-white font-semibold text-[10px]"
                    >
                      Ligar Todos
                    </button>
                  </div>

                  {[
                    {
                      key: 'whatsapp',
                      label: 'Bot WhatsApp',
                      Icon: Smartphone,
                      color: 'text-emerald-400',
                      on:
                        db.channels?.whatsappQr?.autoReplyEnabled !== false &&
                        db.settings?.globalAutoReply !== false
                    },
                    {
                      key: 'instagram',
                      label: 'Bot Instagram',
                      Icon: Instagram,
                      color: 'text-pink-400',
                      on:
                        db.channels?.instagram?.autoReplyEnabled !== false &&
                        db.settings?.globalAutoReply !== false
                    },
                    {
                      key: 'telegram',
                      label: 'Bot Telegram',
                      Icon: MessageCircle,
                      color: 'text-sky-400',
                      on:
                        db.channels?.telegram?.autoReplyEnabled !== false &&
                        db.settings?.globalAutoReply !== false
                    },
                    {
                      key: 'widget',
                      label: 'Bot do Site',
                      Icon: Globe,
                      color: 'text-indigo-400',
                      on:
                        db.widget?.autoReplyEnabled !== false &&
                        db.settings?.globalAutoReply !== false
                    }
                  ].map(item => {
                    const ItemIcon = item.Icon;
                    return (
                      <div key={item.key} className="flex items-center justify-between py-1">
                        <span className="font-medium flex items-center gap-2">
                          <ItemIcon className={`w-3.5 h-3.5 ${item.color}`} />
                          {item.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleBot?.(item.key, !item.on)}
                          className={`px-2.5 py-1 rounded-lg font-bold text-[10px] flex items-center gap-1 ${
                            item.on
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          <Power className="w-3 h-3" /> {item.on ? 'Automático ON' : 'Pausado'}
                        </button>
                      </div>
                    );
                  })}

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowBotsQuickMenu(false);
                        setInput('/bots');
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
                    >
                      Digitar /bots
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowBotsQuickMenu(false);
                        onOpenBotsCenter?.();
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                    >
                      Abrir Central
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setUseRag(!useRag)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition ${
                useRag
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
              }`}
              title="Consultar Base de Conhecimento (RAG) automaticamente"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">RAG</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (autoSpeak) window.speechSynthesis?.cancel();
                setAutoSpeak(!autoSpeak);
              }}
              className={`p-2 rounded-lg border text-xs transition ${
                autoSpeak
                  ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400'
                  : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
              }`}
              title="Ler respostas em voz alta automaticamente (TTS)"
            >
              {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Exportar Conversa */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 text-slate-500 dark:text-slate-300"
                title="Exportar Conversa"
              >
                <Download className="w-4 h-4" />
              </button>
              {showExportMenu && (
                <div
                  onMouseLeave={() => setShowExportMenu(false)}
                  className="absolute right-0 mt-1.5 w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-30 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      exportConversation(activeConv, 'md', db.settings?.companyName);
                      setShowExportMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                  >
                    <FileText className="w-3.5 h-3.5 text-indigo-400" /> Exportar Markdown (.md)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportConversation(activeConv, 'pdf', db.settings?.companyName);
                      setShowExportMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-400" /> Imprimir / Salvar PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportConversation(activeConv, 'json', db.settings?.companyName);
                      setShowExportMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                  >
                    <FileJson className="w-3.5 h-3.5 text-amber-400" /> Exportar JSON (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportConversation(activeConv, 'txt', db.settings?.companyName);
                      setShowExportMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-400" /> Exportar Texto (.txt)
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* BANNER DE AVISO/ERRO */}
        {errorBanner && (
          <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-between">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {errorBanner}
            </span>
            <button type="button" onClick={() => setErrorBanner('')}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STREAM DE MENSAGENS */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-6">
          {(!activeConv || activeConv.messages.length === 0) && (
            <div className="max-w-2xl mx-auto text-center py-12 space-y-6">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 shadow-lg">
                <IconAvatar icon={activePersona?.avatar} className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{activePersona?.name}</h2>
                <p className="text-sm text-slate-400 mt-1">{activePersona?.role}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                {[
                  {
                    Icon: Zap,
                    title: 'Criar Calculadora no Canvas',
                    prompt: 'Crie uma calculadora científica moderna em HTML para eu testar no Canvas!'
                  },
                  {
                    Icon: DollarSign,
                    title: 'Consultar Base de Preços (RAG)',
                    prompt: 'Quais são os planos comerciais, valores e garantia?'
                  },
                  {
                    Icon: GitFork,
                    title: 'Gerar Fluxograma Visual',
                    prompt: 'Gere um fluxograma Mermaid completo de atendimento comercial.'
                  },
                  {
                    Icon: Smartphone,
                    title: 'Script de Vendas WhatsApp',
                    prompt: '/vendas'
                  }
                ].map((card, idx) => {
                  const CardIcon = card.Icon;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setInput(card.prompt)}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500/60 bg-slate-50 dark:bg-slate-900/60 text-left transition group"
                    >
                      <div className="font-semibold text-xs flex items-center gap-2 group-hover:text-indigo-400">
                        <CardIcon className="w-4 h-4 text-indigo-400 shrink-0" /> {card.title}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{card.prompt}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeConv?.messages?.map(msg => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`max-w-4xl mx-auto flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0 mt-0.5">
                    <IconAvatar icon={activePersona?.avatar} className="w-5 h-5" />
                  </div>
                )}

                <div
                  className={`max-w-[88%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 ${
                    isUser
                      ? 'bg-indigo-600 text-white rounded-br-sm shadow-md shadow-indigo-600/15'
                      : 'bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800/90 rounded-bl-sm'
                  }`}
                >
                  {/* Anexos enviados na mensagem */}
                  {msg.attachments?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2.5">
                      {msg.attachments.map((att, idx) =>
                        att.previewUrl ? (
                          <img
                            key={idx}
                            src={att.previewUrl}
                            alt={att.name}
                            className="h-28 rounded-lg object-cover border border-white/20"
                          />
                        ) : (
                          <div
                            key={idx}
                            className="px-2.5 py-1.5 rounded-lg bg-black/20 text-xs flex items-center gap-1.5"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>{att.name}</span>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {isUser ? (
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</div>
                  ) : (
                    <MarkdownRenderer
                      content={msg.content}
                      onOpenCanvas={art => setCanvasArtifact(art)}
                    />
                  )}

                  {/* Fontes RAG citadas */}
                  {!isUser && msg.ragSources?.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-emerald-500 font-medium flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Fontes RAG:
                      </span>
                      {msg.ragSources.map((src, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-[10px]"
                        >
                          {src}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Barra de Ações da Mensagem */}
                  <div
                    className={`mt-2.5 flex items-center gap-2 text-[11px] ${
                      isUser ? 'text-indigo-200 justify-end' : 'text-slate-400 justify-between'
                    }`}
                  >
                    {!isUser && (
                      <span className="font-mono text-[10px] opacity-75">
                        {msg.provider}/{msg.model}
                        {msg.tokens ? ` • ~${msg.tokens} tok` : ''}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(msg.content || '');
                          setCopiedId(msg.id);
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                        title="Copiar texto"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {!isUser && (
                        <>
                          <button
                            type="button"
                            onClick={() => speakText(msg.id, msg.content)}
                            className={`p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 ${
                              speakingMsgId === msg.id ? 'text-indigo-400 animate-pulse' : ''
                            }`}
                            title="Ouvir mensagem em voz alta (TTS)"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRegenerate(msg.id)}
                            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                            title="Regenerar resposta"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="max-w-4xl mx-auto flex gap-3.5 items-center">
              <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <IconAvatar icon={activePersona?.avatar} className="w-5 h-5" />
              </div>
              <div className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-400">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:300ms]" />
                <span className="ml-1">Gerando resposta inteligente...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* COMPOSER DE ENTRADA (ARQUIVOS + SLASH PROMPTS + VOZ + ENVIO) */}
        <div className="px-4 sm:px-8 pb-4 pt-2 border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-950">
          <div className="max-w-4xl mx-auto relative">
            {/* Menu Pop-up de Comandos "/" */}
            {slashMatches.length > 0 && (
              <div className="absolute bottom-full mb-2 left-0 w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden z-20">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-indigo-400 bg-slate-100 dark:bg-slate-800/80 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" /> Biblioteca de Comandos Rápidos
                </div>
                {slashMatches.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setInput(p.content)}
                    className="w-full px-3.5 py-2 text-left hover:bg-indigo-600/15 flex items-center justify-between text-xs border-t border-slate-100 dark:border-slate-800"
                  >
                    <div>
                      <span className="font-mono font-bold text-indigo-400 mr-2">{p.command}</span>
                      <span className="font-medium">{p.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">{p.category}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Prévia de Anexos */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {attachments.map((att, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                  >
                    {att.mimeType?.startsWith('image/') ? (
                      <img src={att.base64Data} alt="" className="w-6 h-6 rounded object-cover" />
                    ) : (
                      <FileText className="w-4 h-4 text-indigo-400" />
                    )}
                    <span className="truncate max-w-[160px]">{att.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachments(attachments.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-2 p-2 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus-within:border-indigo-500 transition shadow-sm"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.txt,.md,.csv,.json,.js,.py,.html,image/*"
                onChange={e => handleFilesSelected(e.target.files)}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition"
                title="Anexar PDF, CSV, TXT, Código ou Imagem (ou cole com Ctrl+V)"
              >
                <Paperclip className="w-5 h-5" />
              </button>

              <textarea
                rows={1}
                value={input}
                onPaste={handlePaste}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder="Digite sua mensagem, '/' para prompts prontos, ou fale pelo microfone..."
                className="flex-1 max-h-40 py-2.5 px-1 bg-transparent text-sm focus:outline-none resize-none"
              />

              <button
                type="button"
                onClick={toggleMicrophone}
                className={`p-2.5 rounded-xl transition ${
                  listening
                    ? 'bg-rose-500 text-white animate-pulse shadow-lg shadow-rose-500/30'
                    : 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
                title={listening ? 'Ouvindo... clique para parar' : 'Comando por Voz (Microfone)'}
              >
                {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                type="submit"
                disabled={sending || (!input.trim() && attachments.length === 0)}
                className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition shadow-md shadow-indigo-600/20"
                title="Enviar mensagem (Enter)"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* PAINEL LATERAL INTERATIVO DO CANVAS */}
      <CanvasPanel artifact={canvasArtifact} onClose={() => setCanvasArtifact(null)} />
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  MessageSquare,
  Sparkles,
  BookOpen,
  Inbox,
  Globe,
  Settings,
  Sun,
  Moon,
  Bot,
  Smartphone,
  Zap,
  ShoppingBag,
  Search,
  LayoutGrid,
  GitBranch,
  Building2,
  Plus,
  Calendar,
  Bell,
  Lock,
  ClipboardList,
  Wrench
} from 'lucide-react';
import ChatStudioView from './components/ChatStudioView.jsx';
import BotsControlCenterView from './components/BotsControlCenterView.jsx';
import MultiScreenMonitorView from './components/MultiScreenMonitorView.jsx';
import ManyChatStudioView from './components/ManyChatStudioView.jsx';
import CatalogCampaignsView from './components/CatalogCampaignsView.jsx';
import OrdersPosLoyaltyView from './components/OrdersPosLoyaltyView.jsx';
import TechServiceOrdersView from './components/TechServiceOrdersView.jsx';
import AppointmentsAgendaView from './components/AppointmentsAgendaView.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import PersonasPromptsView from './components/PersonasPromptsView.jsx';
import KnowledgeFlowsView from './components/KnowledgeFlowsView.jsx';
import OmnichannelInboxView from './components/OmnichannelInboxView.jsx';
import WidgetChannelsView from './components/WidgetChannelsView.jsx';
import WhatsAppManagerView from './components/WhatsAppManagerView.jsx';
import AdminSettingsView from './components/AdminSettingsView.jsx';
import LicenseLockScreen from './components/LicenseLockScreen.jsx';

export default function App() {
  const [db, setDb] = useState(null);
  const [telegramStatus, setTelegramStatus] = useState({ running: false });
  const [activeNav, setActiveNav] = useState('studio'); // 'studio' | 'personas' | 'knowledge' | 'inbox' | 'channels' | 'settings'
  const [activeConvId, setActiveConvId] = useState(null);
  const [sending, setSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [darkMode, setDarkMode] = useState(true);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [authPrompt, setAuthPrompt] = useState(null); // { reason, message }
  const [loginPwd, setLoginPwd] = useState('');
  const [loginErr, setLoginErr] = useState('');

  useEffect(() => {
    const onAuthReq = e => {
      setAuthPrompt(
        e.detail || {
          reason: 'password_required',
          message: 'Faça login com sua Senha de Administrador.'
        }
      );
    };
    window.addEventListener('omnibot:auth-required', onAuthReq);
    return () => window.removeEventListener('omnibot:auth-required', onAuthReq);
  }, []);

  useEffect(() => {
    if (db?.activeCompanyId) {
      window.__OMNIBOT_ACTIVE_COMPANY__ = db.activeCompanyId;
    }
    const enabled = db?.storeConfig?.enabledMenus;
    if (enabled && activeNav !== 'settings' && enabled[activeNav] === false) {
      const order = ['whatsapp', 'orders', 'tech_os', 'sales', 'inbox', 'studio', 'bots', 'manychat', 'settings'];
      const fallback = order.find(id => id === 'settings' || enabled[id] !== false) || 'settings';
      setActiveNav(fallback);
    }
  }, [db?.activeCompanyId, db?.storeConfig]);

  useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (db?.settings?.companyName) {
      document.title = `${db.settings.companyName} — Central Inteligente`;
    }
  }, [db?.settings?.companyName]);

  const fetchBootstrap = async () => {
    const res = await fetch('/api/bootstrap');
    if (res.status === 401) return;
    const data = await res.json();
    if (data.activeCompanyId) {
      window.__OMNIBOT_ACTIVE_COMPANY__ = data.activeCompanyId;
    }
    setAuthPrompt(null);
    setDb(data);
    setTelegramStatus(data.telegramStatus || { running: false });
    if (!activeConvId && data.conversations?.length > 0) {
      setActiveConvId(data.conversations[0].id);
    }
  };

  const refreshInboxFast = async () => {
    try {
      const res = await fetch('/api/inbox');
      if (!res.ok) return;
      const data = await res.json();
      setDb(prev =>
        prev
          ? {
              ...prev,
              inbox: data.inbox,
              leads: data.leads,
              ...(data.whatsappQrState ? { whatsappQrState: data.whatsappQrState } : {}),
              ...(data.whatsappStates ? { whatsappStates: data.whatsappStates } : {}),
              ...(data.licenseState ? { licenseState: data.licenseState } : {})
            }
          : prev
      );
    } catch {}
  };

  useEffect(() => {
    fetchBootstrap();
    // Atualiza o Inbox Omnichannel, Multi-Telas e Status de Licença a cada 2.5s em tempo real!
    const interval = setInterval(refreshInboxFast, 2500);
    return () => clearInterval(interval);
  }, []);

  if (authPrompt) {
    const isBlockedNoPwd = authPrompt.reason === 'remote_blocked_no_password';
    return (
      <div className="min-h-screen w-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-800 p-7 shadow-2xl space-y-5 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 mx-auto flex items-center justify-center text-white shadow-lg">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold">Acesso Protegido — OmniBot Studio</h1>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              {authPrompt.message || 'Informe a Senha de Administrador para acessar o painel.'}
            </p>
          </div>
          {!isBlockedNoPwd && (
            <form
              onSubmit={async e => {
                e.preventDefault();
                setLoginErr('');
                const r = await fetch('/api/auth/login', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ password: loginPwd })
                });
                const data = await r.json();
                if (!r.ok || !data.token) {
                  setLoginErr(data.error || 'Senha incorreta.');
                  return;
                }
                localStorage.setItem('omnibot_studio_token', data.token);
                setLoginPwd('');
                setAuthPrompt(null);
                await fetchBootstrap();
              }}
              className="space-y-3"
            >
              <input
                type="password"
                required
                value={loginPwd}
                onChange={e => setLoginPwd(e.target.value)}
                placeholder="Senha de Administrador"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-center font-bold focus:outline-none focus:border-indigo-500"
              />
              {loginErr && <p className="text-xs text-rose-400 font-semibold">{loginErr}</p>}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition"
              >
                Entrar no Painel
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (!db) {
    return (
      <div className="h-screen w-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center animate-pulse">
          <Bot className="w-7 h-7" />
        </div>
        <p className="text-sm text-slate-400">Inicializando OmniBot Studio...</p>
      </div>
    );
  }

  // SE FOR A VERSÃO DO CLIENTE E A LICENÇA ESTIVER VENCIDA, BLOQUEADA OU NÃO ATIVADA -> TRAVA A TELA!
  if (db.licenseState?.enforced && !db.licenseState?.valid) {
    return (
      <LicenseLockScreen
        licenseState={db.licenseState}
        onActivate={async licenseKey => {
          const r = await fetch('/api/license/activate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ licenseKey })
          });
          const data = await r.json();
          if (data.bootstrap) setDb(data.bootstrap);
          return data;
        }}
        onReverify={async () => {
          const r = await fetch('/api/license/reverify', { method: 'POST' });
          const data = await r.json();
          if (data.bootstrap) setDb(data.bootstrap);
          return data;
        }}
      />
    );
  }

  // Handlers de Conversas & Pastas
  const handleCreateConversation = async ({ folderId = null, personaId = 'omnibot' } = {}) => {
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folderId, personaId })
    });
    const conv = await res.json();
    setDb(prev => ({ ...prev, conversations: [conv, ...prev.conversations] }));
    setActiveConvId(conv.id);
    setActiveNav('studio');
  };

  const handleUpdateConversation = async (id, patch) => {
    const res = await fetch(`/api/conversations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch)
    });
    const updated = await res.json();
    setDb(prev => ({
      ...prev,
      conversations: prev.conversations.map(c => (c.id === id ? updated : c))
    }));
  };

  const handleDeleteConversation = async id => {
    await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
    setDb(prev => {
      const rem = prev.conversations.filter(c => c.id !== id);
      if (activeConvId === id) setActiveConvId(rem[0]?.id || null);
      return { ...prev, conversations: rem };
    });
  };

  const handleCreateFolder = async name => {
    const res = await fetch('/api/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    const folder = await res.json();
    setDb(prev => ({ ...prev, folders: [...prev.folders, folder] }));
  };

  const handleDeleteFolder = async id => {
    await fetch(`/api/folders/${id}`, { method: 'DELETE' });
    fetchBootstrap();
  };

  const handleSendMessage = async payload => {
    setSending(true);
    setErrorBanner('');
    try {
      const res = await fetch('/api/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Erro ao comunicar com o provedor de IA');
        return null;
      }
      setDb(prev => {
        const exists = prev.conversations.some(c => c.id === data.conversation.id);
        const nextConvs = exists
          ? prev.conversations.map(c => (c.id === data.conversation.id ? data.conversation : c))
          : [data.conversation, ...prev.conversations];
        return { ...prev, conversations: nextConvs };
      });
      setActiveConvId(data.conversation.id);
      return data;
    } catch (err) {
      setErrorBanner(err.message);
      return null;
    } finally {
      setSending(false);
    }
  };

  // Personas & Prompts
  const handleSavePersona = async p => {
    await fetch('/api/personas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p)
    });
    fetchBootstrap();
  };

  const handleDeletePersona = async id => {
    await fetch(`/api/personas/${id}`, { method: 'DELETE' });
    fetchBootstrap();
  };

  const handleSavePrompt = async prm => {
    await fetch('/api/prompts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prm)
    });
    fetchBootstrap();
  };

  const handleDeletePrompt = async id => {
    await fetch(`/api/prompts/${id}`, { method: 'DELETE' });
    fetchBootstrap();
  };

  // RAG & Flows
  const handleSaveKnowledge = async doc => {
    await fetch('/api/knowledge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(doc)
    });
    fetchBootstrap();
  };

  const handleDeleteKnowledge = async id => {
    await fetch(`/api/knowledge/${id}`, { method: 'DELETE' });
    fetchBootstrap();
  };

  const handleSaveFlow = async flw => {
    await fetch('/api/flows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(flw)
    });
    fetchBootstrap();
  };

  const handleDeleteFlow = async id => {
    await fetch(`/api/flows/${id}`, { method: 'DELETE' });
    fetchBootstrap();
  };

  // Inbox & Leads
  const handleOperatorReply = async (threadId, text) => {
    await fetch(`/api/inbox/${threadId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    fetchBootstrap();
  };

  const handleChangeThreadStatus = async (threadId, patch) => {
    await fetch(`/api/inbox/${threadId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch)
    });
    fetchBootstrap();
  };

  const handleSimulateIncoming = async payload => {
    const res = await fetch('/api/widget/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    await fetchBootstrap();
    return data;
  };

  const handleSaveLead = async lead => {
    await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lead)
    });
    fetchBootstrap();
  };

  const handleDeleteLead = async id => {
    await fetch(`/api/leads/${id}`, { method: 'DELETE' });
    fetchBootstrap();
  };

  const handleToggleBot = async (target, enabled) => {
    const res = await fetch('/api/bots/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target, enabled })
    });
    const data = await res.json();
    if (data.db) {
      setDb(prev => ({ ...prev, ...data.db }));
    } else {
      fetchBootstrap();
    }
  };

  // Handlers Multi-Empresas
  const handleSelectCompany = async companyId => {
    const res = await fetch('/api/companies/select', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyId })
    });
    const data = await res.json();
    if (data.bootstrap) {
      window.__OMNIBOT_ACTIVE_COMPANY__ = data.bootstrap.activeCompanyId || companyId;
      setDb(data.bootstrap);
      setTelegramStatus(data.bootstrap.telegramStatus || { running: false });
      setActiveConvId(data.bootstrap.conversations?.[0]?.id || null);
    } else {
      await fetchBootstrap();
    }
  };

  const handleCreateCompany = async payload => {
    const res = await fetch('/api/companies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.bootstrap) {
      window.__OMNIBOT_ACTIVE_COMPANY__ = data.bootstrap.activeCompanyId || companyId;
      setDb(data.bootstrap);
      setTelegramStatus(data.bootstrap.telegramStatus || { running: false });
      setActiveConvId(data.bootstrap.conversations?.[0]?.id || null);
    } else {
      await fetchBootstrap();
    }
  };

  const handleToggleCompanyBot = async (companyId, enabled) => {
    const res = await fetch(`/api/companies/${companyId}/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled })
    });
    const data = await res.json();
    if (data.bootstrap) {
      setDb(data.bootstrap);
    } else {
      await fetchBootstrap();
    }
  };

  const handleDeleteCompany = async companyId => {
    const res = await fetch(`/api/companies/${companyId}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.bootstrap) {
      setDb(data.bootstrap);
      setActiveConvId(data.bootstrap.conversations?.[0]?.id || null);
    } else {
      await fetchBootstrap();
    }
  };

  const totalUnreadInbox = (db.inbox || []).reduce((acc, t) => acc + (t.unread || 0), 0);

  const enabledMenus = db.storeConfig?.enabledMenus || {};
  const customLabels = db.storeConfig?.menuLabels || {};

  const allNavItems = [
    { id: 'studio', label: 'Chat Studio', icon: MessageSquare },
    { id: 'multiscreen', label: 'Multi-Telas', icon: LayoutGrid, dot: true },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      icon: Smartphone,
      dot: db.whatsappQrState?.status === 'connected'
    },
    {
      id: 'bots',
      label: 'Central Bots',
      icon: Zap,
      dot: db.settings?.globalAutoReply !== false
    },
    { id: 'manychat', label: 'ManyChat', icon: GitBranch },
    {
      id: 'sales',
      label: customLabels.sales?.trim() || 'Vendas & PIX',
      icon: ShoppingBag
    },
    {
      id: 'orders',
      label: customLabels.orders?.trim() || 'Pedidos & PDV',
      icon: ClipboardList,
      badge: (db.orders || []).filter(o => o.status === 'pending_pix').length
    },
    {
      id: 'tech_os',
      label: customLabels.tech_os?.trim() || 'Bancada / OS',
      icon: Wrench,
      badge: (db.serviceOrders || []).filter(
        o => o.status !== 'delivered' && o.status !== 'cancelled'
      ).length
    },
    {
      id: 'agenda',
      label: customLabels.agenda?.trim() || 'Agenda',
      icon: Calendar,
      badge: (db.appointments || []).filter(
        a => a.status !== 'Cancelado' && a.status !== 'Concluído'
      ).length
    },
    { id: 'inbox', label: 'Inbox & CRM', icon: Inbox, badge: totalUnreadInbox },
    { id: 'personas', label: 'Agentes', icon: Sparkles },
    { id: 'knowledge', label: 'Base RAG', icon: BookOpen },
    { id: 'channels', label: 'Widget/Canais', icon: Globe },
    { id: 'settings', label: 'Empresa/IA', icon: Settings }
  ];

  const navItems = allNavItems.filter(
    item => item.id === 'settings' || enabledMenus[item.id] !== false
  );

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* RAIL DE NAVEGAÇÃO PRINCIPAL */}
      <nav className="w-16 sm:w-20 shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col items-center justify-between py-2.5 z-30 overflow-y-auto no-scrollbar">
        <div className="flex flex-col items-center gap-1.5 w-full">
          <div
            onClick={() => setActiveNav('settings')}
            className="flex flex-col items-center cursor-pointer mb-1 px-1"
            title={`Empresa: ${db.settings?.companyName || 'Configurar Nome da Empresa'}`}
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
              <Bot className="w-5 h-5" />
            </div>
            <span className="text-[8.5px] font-bold text-emerald-400 truncate max-w-[68px] mt-1">
              {db.settings?.companyName || 'Sua Empresa'}
            </span>
          </div>

          {navItems.map(item => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`relative w-14 sm:w-16 py-2.5 rounded-xl flex flex-col items-center gap-1 transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[9px] font-medium text-center leading-tight px-0.5">
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="absolute top-1.5 right-2 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
                {item.dot && (
                  <span className="absolute top-2 right-2.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white transition"
            title="Busca & Comando Global (Ctrl + K)"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            title="Alternar Tema Escuro / Claro"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        db={db}
        onNavigate={setActiveNav}
        onSelectConversation={setActiveConvId}
        onToggleBot={handleToggleBot}
        onCreateConversation={() => handleCreateConversation()}
      />

      {/* CONTEÚDO DA VIEW ATIVA + BARRA DE AVISO DO ADMIN / SELEÇÃO DE EMPRESA */}
      <main className="flex-1 h-full flex flex-col overflow-hidden">
        {db.licenseState?.enforced &&
          (db.licenseState?.clientNotice ||
            (db.licenseState?.daysLeft <= 3 && !db.licenseState?.inTrustOverride && db.licenseState?.status !== 'lifetime')) && (
            <div className="px-4 py-1.5 bg-amber-500/15 border-b border-amber-500/30 text-amber-200 text-xs font-semibold flex items-center justify-between gap-3 shrink-0">
              <span className="flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                {db.licenseState.clientNotice || `Atenção: Sua assinatura vence em ${Math.max(0, db.licenseState.daysLeft)} dia(s). Evite interrupção dos robôs!`}
              </span>
              {db.licenseState.inTrustOverride && (
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[10px] font-bold">
                  Liberação Temporária Ativa
                </span>
              )}
            </div>
          )}
        {db.licenseState?.allowMultiCompany !== false && (
        <header className="h-11 shrink-0 px-4 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="hidden sm:inline-flex items-center gap-1 text-slate-400 font-medium">
              <Building2 className="w-3.5 h-3.5 text-emerald-400" /> Empresa Ativa:
            </span>
            <select
              value={db.activeCompanyId || 'comp-main'}
              onChange={e => handleSelectCompany(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-white font-bold text-xs focus:outline-none focus:border-emerald-500 max-w-[240px]"
            >
              {(db.companies || [{ id: 'comp-main', name: db.settings?.companyName || 'Sua Empresa' }]).map(
                c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.productsCount ?? 0} itens)
                  </option>
                )
              )}
            </select>
            <button
              type="button"
              onClick={() => setActiveNav('settings')}
              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 font-semibold flex items-center gap-1 transition"
              title="Gerenciar ou cadastrar novas empresas"
            >
              <Plus className="w-3.5 h-3.5" /> Nova Empresa
            </button>
          </div>

          <div className="hidden md:flex items-center gap-3 text-[11px] text-slate-400">
            <span>
              Catálogo: <strong className="text-emerald-400">{db.catalog?.length || 0}</strong>
            </span>
            <span>
              Empresas Simultâneas: <strong className="text-indigo-400">{db.companies?.length || 1}</strong>
            </span>
          </div>
        </header>
        )}

        <div key={db.activeCompanyId || 'comp-main'} className="flex-1 overflow-hidden">
        {activeNav === 'studio' && (
          <ChatStudioView
            db={db}
            activeConvId={activeConvId}
            setActiveConvId={setActiveConvId}
            onCreateConversation={handleCreateConversation}
            onUpdateConversation={handleUpdateConversation}
            onDeleteConversation={handleDeleteConversation}
            onCreateFolder={handleCreateFolder}
            onDeleteFolder={handleDeleteFolder}
            onSendMessage={handleSendMessage}
            sending={sending}
            errorBanner={errorBanner}
            setErrorBanner={setErrorBanner}
            onToggleBot={handleToggleBot}
            onOpenBotsCenter={() => setActiveNav('bots')}
            onOpenCompanySettings={() => setActiveNav('settings')}
          />
        )}

        {activeNav === 'multiscreen' && (
          <MultiScreenMonitorView
            db={db}
            onToggleBot={handleToggleBot}
            onOperatorReply={handleOperatorReply}
            onSimulateIncoming={handleSimulateIncoming}
          />
        )}

        {activeNav === 'bots' && (
          <BotsControlCenterView
            db={db}
            telegramStatus={telegramStatus}
            onToggleBot={handleToggleBot}
            onSaveChannels={async ch => {
              const res = await fetch('/api/channels', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(ch)
              });
              const data = await res.json();
              setTelegramStatus(data.telegramStatus || { running: false });
              fetchBootstrap();
            }}
            onSaveQrConfig={async qrCfg => {
              await fetch('/api/whatsapp-qr/config', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(qrCfg)
              });
              fetchBootstrap();
            }}
            onSimulateIncoming={handleSimulateIncoming}
            onOpenInbox={() => setActiveNav('inbox')}
            onOpenWhatsAppScreen={() => setActiveNav('whatsapp')}
            onOpenMultiScreen={() => setActiveNav('multiscreen')}
            onSyncBootstrap={nextBootstrap =>
              nextBootstrap ? setDb(nextBootstrap) : fetchBootstrap()
            }
          />
        )}

        {activeNav === 'whatsapp' && (
          <WhatsAppManagerView
            db={db}
            onSaveQrConfig={async qrCfg => {
              await fetch('/api/whatsapp-qr/config', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(qrCfg)
              });
              fetchBootstrap();
            }}
            onOperatorReply={handleOperatorReply}
            onChangeThreadStatus={handleChangeThreadStatus}
            onToggleBot={handleToggleBot}
            onSimulateIncoming={handleSimulateIncoming}
            onRefreshInbox={refreshInboxFast}
            onSyncBootstrap={nextBootstrap =>
              nextBootstrap ? setDb(nextBootstrap) : fetchBootstrap()
            }
          />
        )}

        {activeNav === 'sales' && (
          <CatalogCampaignsView
            db={db}
            onSaveCategories={async categories => {
              await fetch('/api/catalog/categories', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ categories })
              });
              fetchBootstrap();
            }}
            onSaveProduct={async prod => {
              await fetch('/api/catalog', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(prod)
              });
              fetchBootstrap();
            }}
            onDeleteProduct={async id => {
              await fetch(`/api/catalog/${id}`, { method: 'DELETE' });
              fetchBootstrap();
            }}
            onSavePixConfig={async cfg => {
              await fetch('/api/pix/config', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(cfg)
              });
              fetchBootstrap();
            }}
            onSaveCampaign={async camp => {
              await fetch('/api/campaigns', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(camp)
              });
              fetchBootstrap();
            }}
            onRunCampaign={async id => {
              await fetch(`/api/campaigns/${id}/run`, { method: 'POST' });
              fetchBootstrap();
              setTimeout(fetchBootstrap, 2500);
            }}
            onDeleteCampaign={async id => {
              await fetch(`/api/campaigns/${id}`, { method: 'DELETE' });
              fetchBootstrap();
            }}
          />
        )}

        {activeNav === 'orders' && (
          <OrdersPosLoyaltyView
            db={db}
            onCreateOrder={async payload => {
              const r = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
              });
              const data = await r.json();
              await fetchBootstrap();
              return data;
            }}
            onUpdateOrder={async (id, patch) => {
              await fetch(`/api/orders/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(patch)
              });
              await fetchBootstrap();
            }}
            onDeleteOrder={async id => {
              await fetch(`/api/orders/${id}`, { method: 'DELETE' });
              await fetchBootstrap();
            }}
            onSaveCoupon={async cpn => {
              await fetch('/api/coupons', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(cpn)
              });
              await fetchBootstrap();
            }}
            onDeleteCoupon={async id => {
              await fetch(`/api/coupons/${id}`, { method: 'DELETE' });
              await fetchBootstrap();
            }}
            onSaveLoyaltyConfig={async cfg => {
              await fetch('/api/loyalty/config', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(cfg)
              });
              await fetchBootstrap();
            }}
          />
        )}

        {activeNav === 'tech_os' && (
          <TechServiceOrdersView
            db={db}
            onSaveServiceOrder={async payload => {
              const r = await fetch('/api/service-orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
              });
              const data = await r.json();
              await fetchBootstrap();
              return data;
            }}
            onUpdateServiceOrder={async (id, patch) => {
              const r = await fetch(`/api/service-orders/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(patch)
              });
              const data = await r.json();
              await fetchBootstrap();
              return data;
            }}
            onDeleteServiceOrder={async id => {
              await fetch(`/api/service-orders/${id}`, { method: 'DELETE' });
              await fetchBootstrap();
            }}
            onCreateOrder={async payload => {
              const r = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
              });
              const data = await r.json();
              await fetchBootstrap();
              return data;
            }}
          />
        )}

        {activeNav === 'agenda' && (
          <AppointmentsAgendaView
            db={db}
            onSaveBookingConfig={async bookingCfg => {
              await fetch('/api/booking/config', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bookingCfg)
              });
              fetchBootstrap();
            }}
            onSaveAppointment={async apt => {
              const res = await fetch('/api/appointments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(apt)
              });
              const data = await res.json();
              if (res.ok) fetchBootstrap();
              return data;
            }}
            onUpdateAppointment={async (id, patch) => {
              await fetch(`/api/appointments/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(patch)
              });
              fetchBootstrap();
            }}
            onRemindAppointment={async id => {
              const res = await fetch(`/api/appointments/${id}/remind`, {
                method: 'POST'
              });
              const data = await res.json();
              if (res.ok) fetchBootstrap();
              return data;
            }}
            onDeleteAppointment={async id => {
              await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
              fetchBootstrap();
            }}
            onSimulateBooking={handleSimulateIncoming}
          />
        )}

        {activeNav === 'personas' && (
          <PersonasPromptsView
            db={db}
            onSavePersona={handleSavePersona}
            onDeletePersona={handleDeletePersona}
            onSavePrompt={handleSavePrompt}
            onDeletePrompt={handleDeletePrompt}
            onAddMemory={async fact => {
              await fetch('/api/memories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fact })
              });
              fetchBootstrap();
            }}
            onDeleteMemory={async id => {
              await fetch(`/api/memories/${id}`, { method: 'DELETE' });
              fetchBootstrap();
            }}
            onStartChatWithPersona={personaId => handleCreateConversation({ personaId })}
          />
        )}

        {activeNav === 'knowledge' && (
          <KnowledgeFlowsView
            db={db}
            onSaveKnowledge={handleSaveKnowledge}
            onDeleteKnowledge={handleDeleteKnowledge}
            onSaveFlow={handleSaveFlow}
            onDeleteFlow={handleDeleteFlow}
          />
        )}

        {activeNav === 'inbox' && (
          <OmnichannelInboxView
            db={db}
            onOperatorReply={handleOperatorReply}
            onChangeThreadStatus={handleChangeThreadStatus}
            onSimulateIncoming={handleSimulateIncoming}
            onSaveLead={handleSaveLead}
            onDeleteLead={handleDeleteLead}
          />
        )}

        {activeNav === 'channels' && (
          <WidgetChannelsView
            db={db}
            telegramStatus={telegramStatus}
            onSaveWidgetConfig={async cfg => {
              await fetch('/api/widget/config', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(cfg)
              });
              fetchBootstrap();
            }}
            onSaveChannels={async ch => {
              const res = await fetch('/api/channels', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(ch)
              });
              const data = await res.json();
              setTelegramStatus(data.telegramStatus || { running: false });
              fetchBootstrap();
            }}
            onWidgetLiveMessage={handleSimulateIncoming}
          />
        )}

        {activeNav === 'manychat' && (
          <ManyChatStudioView
            db={db}
            onSaveManyChatFlow={async flow => {
              await fetch('/api/manychat-flows', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(flow)
              });
              fetchBootstrap();
            }}
            onDeleteManyChatFlow={async id => {
              await fetch(`/api/manychat-flows/${id}`, { method: 'DELETE' });
              fetchBootstrap();
            }}
            onSimulateIncoming={handleSimulateIncoming}
          />
        )}

        {activeNav === 'settings' && (
          <AdminSettingsView
            db={db}
            onSaveSettings={async s => {
              await fetch('/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(s)
              });
              fetchBootstrap();
            }}
            onSaveStoreConfig={async storeCfg => {
              await fetch('/api/store-config', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(storeCfg)
              });
              await fetchBootstrap();
            }}
            onSaveHumanProfile={async hp => {
              await fetch('/api/human-profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(hp)
              });
              fetchBootstrap();
            }}
            onSaveSpecificMessage={async sp => {
              await fetch('/api/specific-messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(sp)
              });
              fetchBootstrap();
            }}
            onDeleteSpecificMessage={async id => {
              await fetch(`/api/specific-messages/${id}`, { method: 'DELETE' });
              fetchBootstrap();
            }}
            onDeleteAppointment={async id => {
              await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
              fetchBootstrap();
            }}
            onTestHumanAttendant={handleSimulateIncoming}
            onDetectOllama={async baseUrl => {
              const r = await fetch(`/api/ollama/models?baseUrl=${encodeURIComponent(baseUrl || '')}`);
              const data = await r.json();
              fetchBootstrap();
              return data;
            }}
            onImportDb={async parsed => {
              await fetch('/api/admin/import', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(parsed)
              });
              fetchBootstrap();
            }}
            onResetDb={async () => {
              await fetch('/api/admin/reset', { method: 'POST' });
              fetchBootstrap();
            }}
            onSaveSecurity={async secPayload => {
              const r = await fetch('/api/auth/security', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(secPayload)
              });
              const data = await r.json();
              if (data.sessionToken) {
                localStorage.setItem('omnibot_studio_token', data.sessionToken);
              }
              await fetchBootstrap();
              return data;
            }}
            onSelectCompany={handleSelectCompany}
            onCreateCompany={handleCreateCompany}
            onToggleCompanyBot={handleToggleCompanyBot}
            onDeleteCompany={handleDeleteCompany}
            onNavigate={setActiveNav}
          />
        )}
        </div>
      </main>
    </div>
  );
}

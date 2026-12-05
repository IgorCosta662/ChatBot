import React, { useEffect, useState } from 'react';
import {
  Building2,
  MessageSquareHeart,
  ShieldAlert,
  Cpu,
  BarChart3,
  Plus,
  Trash2,
  Check,
  Download,
  Upload,
  RotateCcw,
  RefreshCw,
  Calendar,
  Send,
  Edit3,
  Save,
  UserCheck,
  MapPin,
  Clock,
  CreditCard,
  ShieldCheck,
  Flame,
  DollarSign,
  Target,
  Layers,
  Sliders
} from 'lucide-react';
import MultiCompanyTab from './MultiCompanyTab.jsx';
import StoreMenusConfigTab from './StoreMenusConfigTab.jsx';

export default function AdminSettingsView({
  db,
  onSaveSettings,
  onSaveStoreConfig,
  onSaveHumanProfile,
  onSaveSpecificMessage,
  onDeleteSpecificMessage,
  onDeleteAppointment,
  onTestHumanAttendant,
  onDetectOllama,
  onImportDb,
  onResetDb,
  onSaveSecurity,
  onSelectCompany,
  onCreateCompany,
  onToggleCompanyBot,
  onDeleteCompany,
  onNavigate
}) {
  const canMultiCompany = db.licenseState?.allowMultiCompany !== false;
  const [tab, setTab] = useState(canMultiCompany ? 'companies' : 'company');
  const [form, setForm] = useState(db.settings || {});
  const [hp, setHp] = useState({
    companyName: db.settings?.companyName || 'Sua Empresa Tech',
    ...(db.humanProfile || {})
  });
  const [saved, setSaved] = useState(false);
  const [ollamaMsg, setOllamaMsg] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [externalApiKey, setExternalApiKey] = useState('');

  // Mensagem específica sendo criada/editada
  const [editingSpec, setEditingSpec] = useState(null);

  // Simulador rápido do Atendente Humano Virtual
  const [testInput, setTestInput] = useState('Oi! Achei um pouco caro, tem desconto no PIX?');
  const [testReply, setTestReply] = useState('');

  useEffect(() => {
    setForm(db.settings || {});
    setHp({
      companyName: db.settings?.companyName || 'Sua Empresa Tech',
      ...(db.humanProfile || {})
    });
  }, [db.settings, db.humanProfile]);

  const showSavedFeedback = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  const handleSaveCompanyAndHuman = async () => {
    await onSaveHumanProfile(hp);
    showSavedFeedback();
  };

  const handleSaveAiSettings = async () => {
    await onSaveSettings({ ...form, companyName: hp.companyName });
    showSavedFeedback();
  };

  const updateProvider = (prov, patch) => {
    setForm(prev => ({
      ...prev,
      providers: {
        ...prev.providers,
        [prov]: {
          ...(prev.providers?.[prov] || {}),
          ...patch
        }
      }
    }));
  };

  const runLiveTest = async e => {
    e.preventDefault();
    if (!testInput.trim()) return;
    await onSaveHumanProfile(hp);
    const res = await onTestHumanAttendant({
      sessionId: 'test-human-attendant',
      channel: 'whatsapp',
      customerName: 'Cliente Teste',
      text: testInput
    });
    setTestReply(res?.replyText || 'Sem resposta.');
  };

  const exportFullBackup = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-${(hp.companyName || 'omnibot').toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importFullBackup = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await onImportDb(JSON.parse(reader.result));
      } catch {
        alert('Arquivo JSON inválido.');
      }
    };
    reader.readAsText(file);
  };

  const stats = db.analytics || {};

  return (
    <div className="h-full overflow-y-auto p-6 max-w-6xl mx-auto space-y-6">
      {/* TOPO E ABAS DE CONFIGURAÇÃO */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-emerald-400" /> Configurações da Empresa & Atendente Virtual
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Personalize o nome da sua empresa, configure seu funcionário virtual autônomo e cadastre mensagens específicas!
          </p>
        </div>

        {saved && (
          <div className="px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5">
            <Check className="w-4 h-4" /> Alterações salvas e aplicadas em todos os bots!
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 bg-slate-200 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-300 dark:border-slate-800 text-xs font-semibold">
        {[
          ...(canMultiCompany
            ? [
                {
                  id: 'companies',
                  label: `Minhas Empresas / Lojas (${db.companies?.length || 1})`,
                  icon: Layers
                }
              ]
            : []),
          { id: 'company', label: 'Perfil desta Empresa & Closer', icon: Building2 },
          { id: 'store_menus', label: 'Menus & Tipo de Loja', icon: Sliders },
          {
            id: 'messages',
            label: `Mensagens Específicas (${db.specificMessages?.length || 0})`,
            icon: MessageSquareHeart
          },
          {
            id: 'objections',
            label:
              db.storeConfig?.enabledMenus?.agenda === false
                ? 'Quebra de Objeções (Closer)'
                : `Quebra de Objeções & Agenda (${db.appointments?.length || 0})`,
            icon: ShieldAlert
          },
          { id: 'ai', label: 'Chaves de IA (Gemini / GPT / Ollama)', icon: Cpu },
          { id: 'analytics', label: 'Métricas & Backup', icon: BarChart3 }
        ].map(t => {
          const TabIcon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 ${
                tab === t.id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <TabIcon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          ABA 0: GERENCIADOR MULTI-EMPRESAS & LOJAS SIMULTÂNEAS
         ===================================================================== */}
      {tab === 'companies' && (
        <MultiCompanyTab
          db={db}
          onSelectCompany={onSelectCompany}
          onCreateCompany={onCreateCompany}
          onToggleCompanyBot={onToggleCompanyBot}
          onDeleteCompany={onDeleteCompany}
          onNavigate={onNavigate}
          onOpenMenusConfig={() => setTab('store_menus')}
        />
      )}

      {tab === 'store_menus' && (
        <StoreMenusConfigTab
          db={db}
          onSaveStoreConfig={onSaveStoreConfig}
          onShowSaved={showSavedFeedback}
        />
      )}

      {/* =====================================================================
          ABA 1: PERFIL DA EMPRESA & SUBSTITUTO DE ATENDENTE HUMANO
         ===================================================================== */}
      {tab === 'company' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 className="font-bold text-base flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-400" /> Dados da Sua Empresa & Funcionário Virtual
                </h2>
                <p className="text-xs text-slate-400">
                  Ao salvar, o nome da empresa e do atendente atualizam instantaneamente no WhatsApp, Instagram, Telegram, Site e PIX!
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveCompanyAndHuman}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" /> Salvar Perfil da Empresa
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" /> Nome da Sua Empresa / Loja
                </label>
                <input
                  value={hp.companyName || ''}
                  onChange={e => setHp({ ...hp, companyName: e.target.value })}
                  placeholder="Ex: Loja Tech do Igor"
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border-2 border-emerald-500/40 focus:border-emerald-500 text-sm font-bold"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Ramo de Atuação / Nicho</label>
                <input
                  value={hp.businessNiche || ''}
                  onChange={e => setHp({ ...hp, businessNiche: e.target.value })}
                  placeholder="Ex: Loja de Roupas / Clínica / Agência / Delivery"
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-indigo-400 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" /> Nome do(a) Atendente Virtual (Quem fala c/ o cliente)
                </label>
                <input
                  value={hp.attendantName || ''}
                  onChange={e => setHp({ ...hp, attendantName: e.target.value })}
                  placeholder="Ex: Sofia, Mariana, Lucas..."
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-indigo-500/40 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Cargo do Atendente Virtual</label>
                <input
                  value={hp.attendantRole || ''}
                  onChange={e => setHp({ ...hp, attendantRole: e.target.value })}
                  placeholder="Ex: Consultora Comercial"
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" /> Endereço Físico ou Área de Atendimento
                </label>
                <input
                  value={hp.address || ''}
                  onChange={e => setHp({ ...hp, address: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> Horário de Funcionamento
                </label>
                <input
                  value={hp.businessHoursText || ''}
                  onChange={e => setHp({ ...hp, businessHoursText: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-slate-400" /> Formas de Pagamento Aceitas
                </label>
                <input
                  value={hp.paymentMethods || ''}
                  onChange={e => setHp({ ...hp, paymentMethods: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" /> Prazo de Entrega & Garantia
                </label>
                <input
                  value={hp.deliveryAndWarranty || ''}
                  onChange={e => setHp({ ...hp, deliveryAndWarranty: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
            </div>

            {/* Comportamento de Substituição de Humano */}
            <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hp.replaceHumanMode !== false}
                  onChange={e => setHp({ ...hp, replaceHumanMode: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
                <div>
                  <div className="text-xs font-bold">Substituir Humano 100%</div>
                  <div className="text-[10px] text-slate-400">Age como pessoa real da equipe</div>
                </div>
              </label>

              <div>
                <label className="text-[11px] text-slate-300 font-semibold">Tom de Voz</label>
                <select
                  value={hp.tone || 'friendly'}
                  onChange={e => setHp({ ...hp, tone: e.target.value })}
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="friendly">Humano, Simpático & Natural</option>
                  <option value="closer">Vendedor Closer (Persuasivo)</option>
                  <option value="formal">Executivo & Formal</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-300 font-semibold">
                  Desconto Máximo Autorizado ({hp.maxDiscountPercent ?? 10}%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="30"
                  step="5"
                  value={hp.maxDiscountPercent ?? 10}
                  onChange={e => setHp({ ...hp, maxDiscountPercent: Number(e.target.value) })}
                  className="w-full mt-2 accent-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* SIMULADOR AO VIVO DO ATENDENTE VIRTUAL */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="w-4 h-4" /> Testar Seu Atendente Virtual Agora
              </div>
              <p className="text-xs text-slate-400">
                Veja como <strong>{hp.attendantName || 'Sofia'}</strong> da <strong>{hp.companyName || 'sua empresa'}</strong> vai responder seus clientes no WhatsApp/Instagram:
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  'Bom dia!',
                  'Achei caro, tem desconto?',
                  'Onde fica o endereço?',
                  'Quero agendar amanhã às 15h'
                ].map((sample, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setTestInput(sample)}
                    className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-[11px] text-indigo-300"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>

            {testReply && (
              <div className="p-3.5 rounded-2xl bg-[#005c4b] text-white text-xs whitespace-pre-wrap leading-relaxed shadow">
                <div className="text-[10px] opacity-80 font-bold mb-1 flex items-center gap-1">
                  <UserCheck className="w-3 h-3" /> {hp.attendantName} ({hp.companyName}):
                </div>
                {testReply}
              </div>
            )}

            <form onSubmit={runLiveTest} className="flex gap-2">
              <input
                value={testInput}
                onChange={e => setTestInput(e.target.value)}
                placeholder="Simule a fala de um cliente..."
                className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Testar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          ABA 2: MENSAGENS ESPECÍFICAS & SAUDAÇÕES DA EMPRESA
         ===================================================================== */}
      {tab === 'messages' && (
        <div className="space-y-6">
          {/* Mensagens Automáticas Padrão */}
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <MessageSquareHeart className="w-4 h-4 text-emerald-400" /> Mensagens Automáticas Oficiais da Empresa
                </h3>
                <p className="text-xs text-slate-400">
                  Variáveis disponíveis: <code>{'{{cliente}}'}</code>, <code>{'{{empresa}}'}</code>, <code>{'{{atendente}}'}</code>, <code>{'{{saudacao}}'}</code>, <code>{'{{horario}}'}</code>
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveCompanyAndHuman}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Salvar Mensagens Padrão
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-emerald-400">
                  Saudação de Boas-Vindas (1º Contato)
                </label>
                <textarea
                  rows={3}
                  value={hp.welcomeMessage || ''}
                  onChange={e => setHp({ ...hp, welcomeMessage: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-indigo-400">
                  Menu / Resposta Consultiva Geral
                </label>
                <textarea
                  rows={3}
                  value={hp.fallbackHumanReply || ''}
                  onChange={e => setHp({ ...hp, fallbackHumanReply: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-amber-400">
                  Mensagem de Recuperação (Follow-up p/ quem sumiu)
                </label>
                <textarea
                  rows={2}
                  value={hp.followUpMessage || ''}
                  onChange={e => setHp({ ...hp, followUpMessage: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-pink-400">
                  Mensagem de Agradecimento / Despedida
                </label>
                <textarea
                  rows={2}
                  value={hp.farewellMessage || ''}
                  onChange={e => setHp({ ...hp, farewellMessage: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Lista Ilimitada de Mensagens Específicas */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Target className="w-4 h-4 text-indigo-400" /> Mensagens Específicas por Palavra ou Assunto
                </h3>
                <p className="text-xs text-slate-400">
                  Sempre que o cliente mencionar uma dessas palavras no WhatsApp, Instagram, Telegram ou Site, o atendente responde exatamente o que você definiu!
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditingSpec({
                    title: '',
                    triggers: '',
                    reply: 'Olá, {{cliente}}! Aqui na **{{empresa}}** ...',
                    active: true
                  })
                }
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Nova Mensagem Específica
              </button>
            </div>

            {editingSpec && (
              <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-indigo-500/40 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400">Título Interno</label>
                    <input
                      value={editingSpec.title}
                      onChange={e => setEditingSpec({ ...editingSpec, title: e.target.value })}
                      placeholder="Ex: Política de Troca / Estacionamento / Cardápio"
                      className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">
                      Quando o cliente escrever (separe palavras por vírgula)
                    </label>
                    <input
                      value={editingSpec.triggers}
                      onChange={e => setEditingSpec({ ...editingSpec, triggers: e.target.value })}
                      placeholder="troca, devolucao, tamanho errado"
                      className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-slate-400">Resposta Específica Exata</label>
                  <textarea
                    rows={3}
                    value={editingSpec.reply}
                    onChange={e => setEditingSpec({ ...editingSpec, reply: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSpec(null)}
                    className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onSaveSpecificMessage(editingSpec);
                      setEditingSpec(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                  >
                    Salvar Mensagem Específica
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(db.specificMessages || []).map(sp => (
                <div
                  key={sp.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-indigo-300">{sp.title}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingSpec(sp)}
                        className="p-1.5 rounded hover:bg-slate-800 text-slate-400"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSpecificMessage(sp.id)}
                        className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="text-[11px] text-emerald-400 font-mono">
                    Gatilhos: {sp.triggers}
                  </div>
                  <p className="text-xs text-slate-300 whitespace-pre-wrap">{sp.reply}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          ABA 3: QUEBRA DE OBJEÇÕES & AGENDA AUTOMÁTICA
         ===================================================================== */}
      {tab === 'objections' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" /> Scripts de Quebra de Objeção (Vendedor Closer)
              </h3>
              <button
                type="button"
                onClick={handleSaveCompanyAndHuman}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Salvar Scripts
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5" /> Quando o cliente diz: "Está caro" / "Tem desconto?"
              </label>
              <textarea
                rows={3}
                value={hp.objectionScripts?.tooExpensive || ''}
                onChange={e =>
                  setHp({
                    ...hp,
                    objectionScripts: { ...hp.objectionScripts, tooExpensive: e.target.value }
                  })
                }
                className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-indigo-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Quando o cliente diz: "Vou pensar" / "Depois eu volto"
              </label>
              <textarea
                rows={3}
                value={hp.objectionScripts?.willThink || ''}
                onChange={e =>
                  setHp({
                    ...hp,
                    objectionScripts: { ...hp.objectionScripts, willThink: e.target.value }
                  })
                }
                className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Quando o cliente pergunta: "É seguro?" / "Funciona mesmo?"
              </label>
              <textarea
                rows={3}
                value={hp.objectionScripts?.trustWarranty || ''}
                onChange={e =>
                  setHp({
                    ...hp,
                    objectionScripts: { ...hp.objectionScripts, trustWarranty: e.target.value }
                  })
                }
                className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
              />
            </div>
          </div>

          {/* AGENDA DE HORÁRIOS OU RESUMO DE LOGÍSTICA (SE LOJA NÃO USA AGENDA) */}
          {db.storeConfig?.enabledMenus?.agenda === false ? (
            <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Sliders className="w-5 h-5 text-emerald-400" /> Modo Loja de Produtos (Sem Agenda)
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                A <strong>Agenda de Horários</strong> está desativada para esta loja para manter o painel limpo e focar 100% em venda direta de produtos, catálogo e PIX!
              </p>
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                <div>
                  <span className="text-slate-400">Entrega:</span>{' '}
                  <strong>{db.storeConfig?.operations?.deliveryRegionAndTime || 'Ativa'}</strong>
                </div>
                {Number(db.storeConfig?.operations?.freeShippingThreshold) > 0 && (
                  <div>
                    <span className="text-slate-400">Frete Grátis:</span>{' '}
                    <strong className="text-emerald-400">
                      Acima de R$ {Number(db.storeConfig.operations.freeShippingThreshold).toFixed(2)}
                    </strong>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setTab('store_menus')}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition"
              >
                Personalizar Menus ou Reativar Agenda
              </button>
            </div>
          ) : (
            <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-400" /> Agenda Automática do Atendente
              </h3>
              <p className="text-xs text-slate-400">
                Quando um cliente pede para <em>"agendar horário / consulta / reunião"</em> no WhatsApp, Instagram ou Site, o próprio bot coleta o dia/hora e registra aqui!
              </p>

              <div className="space-y-2.5">
                {(db.appointments || []).map(apt => (
                  <div
                    key={apt.id}
                    className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-xs text-emerald-300 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" /> {apt.slot}
                      </div>
                      <div className="text-xs font-semibold mt-0.5">{apt.customerName}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{apt.notes}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteAppointment(apt.id)}
                      className="p-1 text-rose-400 hover:bg-rose-500/20 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          ABA 4: MOTORES DE IA (GEMINI, OPENAI, GROQ, OLLAMA)
         ===================================================================== */}
      {tab === 'ai' && (
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Cpu className="w-5 h-5 text-indigo-400" /> Configuração dos Provedores de IA
              </h2>
              <p className="text-xs text-slate-400">
                O <strong>Motor Local Humanizado</strong> já funciona sem chave alguma! Se quiser respostas generativas livres em nuvem, conecte Gemini, OpenAI, Groq ou Ollama abaixo.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveAiSettings}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
            >
              Salvar Motores de IA
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400">Provedor Padrão Global</label>
              <select
                value={form.activeProvider || 'local'}
                onChange={e => {
                  const p = e.target.value;
                  setForm({
                    ...form,
                    activeProvider: p,
                    activeModel: form.providers?.[p]?.defaultModel || ''
                  });
                }}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
              >
                <option value="local">Motor Atendente Humano Local (Sem Chave)</option>
                <option value="gemini">Google Gemini API</option>
                <option value="openai">OpenAI (GPT-4o)</option>
                <option value="groq">Groq (Llama 3.3 Ultrarrápido)</option>
                <option value="anthropic">Anthropic Claude</option>
                <option value="ollama">Ollama (100% Offline no PC)</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400">
                Velocidade da Voz TTS ({form.voiceRate || 1.05}x)
              </label>
              <input
                type="range"
                min="0.7"
                max="1.6"
                step="0.05"
                value={form.voiceRate || 1.05}
                onChange={e => setForm({ ...form, voiceRate: Number(e.target.value) })}
                className="w-full mt-3 accent-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 space-y-2">
              <div className="font-bold text-sm text-indigo-300">Google Gemini API</div>
              <input
                type="password"
                value={form.providers?.gemini?.apiKey || ''}
                onChange={e => updateProvider('gemini', { apiKey: e.target.value })}
                placeholder="AIzaSy..."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono"
              />
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 space-y-2">
              <div className="font-bold text-sm text-emerald-300">OpenAI API</div>
              <input
                type="password"
                value={form.providers?.openai?.apiKey || ''}
                onChange={e => updateProvider('openai', { apiKey: e.target.value })}
                placeholder="sk-proj-..."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono"
              />
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 space-y-2">
              <div className="font-bold text-sm text-amber-300">Groq Cloud API</div>
              <input
                type="password"
                value={form.providers?.groq?.apiKey || ''}
                onChange={e => updateProvider('groq', { apiKey: e.target.value })}
                placeholder="gsk_..."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono"
              />
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 space-y-2">
              <div className="font-bold text-sm text-purple-300">Anthropic Claude API</div>
              <input
                type="password"
                value={form.providers?.anthropic?.apiKey || ''}
                onChange={e => updateProvider('anthropic', { apiKey: e.target.value })}
                placeholder="sk-ant-..."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono"
              />
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-sky-300">Ollama Local</span>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await onDetectOllama(form.providers?.ollama?.baseUrl);
                    setOllamaMsg(
                      res.ok ? `Modelos detectados: ${res.models.join(', ')}` : `Aviso: ${res.error}`
                    );
                  }}
                  className="px-2 py-0.5 rounded bg-slate-800 text-[11px] flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Detectar
                </button>
              </div>
              <input
                value={form.providers?.ollama?.baseUrl || 'http://localhost:11434'}
                onChange={e => updateProvider('ollama', { baseUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono"
              />
              {ollamaMsg && <p className="text-[11px] text-slate-400">{ollamaMsg}</p>}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          ABA 5: MÉTRICAS & BACKUP COMPLETO
         ===================================================================== */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Mensagens Totais', val: stats.totalMessages || 0 },
              { label: 'Consultas Base RAG', val: stats.ragHits || 0 },
              { label: 'Leads no Funil', val: db.leads?.length || 0 },
              { label: 'Horários Agendados', val: db.appointments?.length || 0 }
            ].map((kpi, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800"
              >
                <div className="text-xs text-slate-400">{kpi.label}</div>
                <div className="text-2xl font-extrabold text-indigo-400 mt-1">{kpi.val}</div>
              </div>
            ))}
          </div>

          {/* SEGURANÇA DO PAINEL & CHAVE DE API EXTERNA */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> Segurança de Acesso & Chave da API Externa
                </h3>
                <p className="text-xs text-slate-400">
                  Proteja o painel com Senha de Administrador (obrigatório p/ túneis/VPS) e exija X-API-Key no endpoint /api/v1/external/chat.
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  db.securitySummary?.hasAdminPassword
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {db.securitySummary?.hasAdminPassword
                  ? 'Senha de Admin Ativa'
                  : 'Modo Local (Sem Senha)'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400">
                  Definir / Alterar Senha de Administrador (mín. 4 caracteres)
                </label>
                <input
                  type="password"
                  value={newAdminPassword}
                  onChange={e => setNewAdminPassword(e.target.value)}
                  placeholder="Nova senha do painel..."
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">
                  Chave Secreta p/ API Externa (X-API-Key) {db.securitySummary?.externalApiKeyPreview ? `• Atual: ${db.securitySummary.externalApiKeyPreview}` : ''}
                </label>
                <input
                  type="password"
                  value={externalApiKey}
                  onChange={e => setExternalApiKey(e.target.value)}
                  placeholder="Ex: omni_live_987654321..."
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (!onSaveSecurity) return;
                  await onSaveSecurity({
                    ...(newAdminPassword.trim() ? { newAdminPassword: newAdminPassword.trim() } : {}),
                    ...(externalApiKey.trim() ? { externalApiKey: externalApiKey.trim() } : {})
                  });
                  setNewAdminPassword('');
                  setExternalApiKey('');
                  showSavedFeedback();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Salvar Credenciais de Segurança
              </button>
              {db.securitySummary?.hasAdminPassword && (
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm('Remover a senha e voltar ao modo local direto?')) {
                      await onSaveSecurity?.({ clearAdminPassword: true });
                      localStorage.removeItem('omnibot_studio_token');
                      showSavedFeedback();
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Remover Senha Local
                </button>
              )}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Save className="w-4 h-4 text-indigo-400" /> Backup Completo & Restauração
              </h3>
              <p className="text-xs text-slate-400">
                Salve ou restaure todas as conversas, configurações da empresa, funis ManyChat e produtos.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportFullBackup}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Exportar JSON
              </button>
              <label className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-4 h-4" /> Importar JSON
                <input type="file" accept=".json" onChange={importFullBackup} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Restaurar configurações de demonstração originais?')) {
                    onResetDb();
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-400 text-xs font-semibold flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" /> Resetar Padrão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

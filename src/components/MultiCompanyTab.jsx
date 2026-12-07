import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Check,
  Smartphone,
  ShoppingBag,
  Users,
  Power,
  Trash2,
  Sparkles,
  QrCode,
  ArrowRight,
  Store,
  Stethoscope,
  UtensilsCrossed,
  GraduationCap,
  FilePlus2,
  Dumbbell,
  Monitor,
  Scissors,
  Heart,
  Wrench,
  Home,
  Calendar,
  Sliders,
  Pill,
  Shirt,
  ShoppingCart,
  Cake,
  Hammer,
  Sofa,
  Gift,
  Glasses,
  Briefcase,
  Plane,
  Boxes,
  ClipboardList,
  Cpu
} from 'lucide-react';

const TEMPLATE_ICONS = {
  clinica: Stethoscope,
  barbearia_estetica: Scissors,
  academia: Dumbbell,
  otica: Glasses,
  petshop: Heart,
  oficina: Wrench,
  imobiliaria: Home,
  advocacia_contabil: Briefcase,
  turismo_hotelaria: Plane,
  suplementos: Dumbbell,
  moda_roupas: Shirt,
  mercado_bebidas: ShoppingCart,
  confeitaria: Cake,
  autopecas: Wrench,
  construcao: Hammer,
  celulares_tech: Smartphone,
  moveis_decor: Sofa,
  floricultura: Gift,
  atacado_b2b: Boxes,
  farmacia: Pill,
  informatica: Monitor,
  informatica_gamer: Cpu,
  loja: Store,
  servicos: Stethoscope,
  delivery: UtensilsCrossed,
  infoproduto: GraduationCap,
  blank: FilePlus2
};

const DEFAULT_TEMPLATES = {
  loja: {
    id: 'loja',
    label: 'Loja Física / E-commerce / Varejo',
    description: 'Roupas, eletrônicos, cosméticos, acessórios (já vem c/ produtos, frete e closer).',
    color: '#10b981',
    businessNiche: 'Loja & Comércio Varejista',
    attendantName: 'Camila'
  },
  servicos: {
    id: 'servicos',
    label: 'Serviços, Clínica, Estética ou Assistência',
    description: 'Clínicas, barbearias, oficinas, consultorias (foco em agendamento + pacotes).',
    color: '#6366f1',
    businessNiche: 'Prestação de Serviços & Atendimento',
    attendantName: 'Mariana'
  },
  delivery: {
    id: 'delivery',
    label: 'Delivery, Restaurante, Pizzaria ou Açaí',
    description: 'Cardápio com fotos, combos promocionais e fechamento rápido no PIX.',
    color: '#f59e0b',
    businessNiche: 'Gastronomia & Delivery Rápido',
    attendantName: 'Lucas'
  },
  infoproduto: {
    id: 'infoproduto',
    label: 'Cursos, Mentorias, SaaS ou Infoprodutos',
    description: 'Planos digitais, link de checkout, bônus e garantia de 7 dias.',
    color: '#8b5cf6',
    businessNiche: 'Educação Digital, Mentorias & Software',
    attendantName: 'Sofia'
  },
  blank: {
    id: 'blank',
    label: 'Empresa em Branco (Do Zero)',
    description: 'Estrutura limpa para cadastrar seus produtos ou serviços manualmente.',
    color: '#06b6d4',
    businessNiche: 'Comércio & Serviços',
    attendantName: 'Atendente'
  }
};

export default function MultiCompanyTab({
  db,
  onSelectCompany,
  onCreateCompany,
  onToggleCompanyBot,
  onDeleteCompany,
  onNavigate,
  onOpenMenusConfig
}) {
  const companies = db.companies || [];
  const activeCompanyId = db.activeCompanyId || 'comp-main';
  const waStates = db.whatsappStates || {};
  const templatesMap = db.companyTemplates || DEFAULT_TEMPLATES;
  const templateList = Object.values(templatesMap);

  const [creating, setCreating] = useState(false);
  const [sectorFilter, setSectorFilter] = useState('all');
  const [newComp, setNewComp] = useState({
    templateId: 'suplementos',
    name: '',
    attendantName: 'Rafael',
    businessNiche: 'Suplementos Alimentares & Artigos Fitness',
    pixKey: '',
    merchantCity: 'SAO PAULO',
    color: '#ef4444'
  });

  const handleChooseTemplate = tpl => {
    setNewComp(prev => ({
      ...prev,
      templateId: tpl.id,
      attendantName: tpl.attendantName || 'Sofia',
      businessNiche: tpl.businessNiche || 'Comércio & Serviços',
      color: tpl.color || '#10b981'
    }));
  };

  const handleCreateSubmit = async e => {
    e.preventDefault();
    if (!newComp.name.trim()) return;
    await onCreateCompany(newComp);
    setCreating(false);
    setNewComp({
      templateId: 'loja',
      name: '',
      attendantName: 'Camila',
      businessNiche: 'Loja & Comércio Varejista',
      pixKey: '',
      merchantCity: 'SAO PAULO',
      color: '#10b981'
    });
  };

  const activeBotsCount = companies.filter(c => c.autoReply !== false).length;

  return (
    <div className="space-y-6">
      {/* BANNER EXPLICATIVO MULTI-EMPRESAS */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-600/20 via-emerald-600/15 to-slate-900 border border-indigo-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
            <Sparkles className="w-3.5 h-3.5" /> Modo Multi-Empresas Simultâneo 24h
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {companies.length} {companies.length === 1 ? 'Empresa Cadastrada' : 'Empresas Cadastradas'} •{' '}
            {activeBotsCount} Operando no Automático
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-300 max-w-2xl">
            Cada empresa abaixo possui seu próprio <strong>Catálogo de Produtos/Serviços</strong>,{' '}
            <strong>Chave PIX</strong>, <strong>WhatsApp QR independente</strong>,{' '}
            <strong>Treinamento de IA Closer</strong> e <strong>CRM isolado</strong>, atendendo clientes ao mesmo tempo!
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreating(prev => !prev)}
          className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 shrink-0 transition"
        >
          <Plus className="w-4 h-4" />
          {creating ? 'Fechar Formulário' : 'Cadastrar Nova Empresa'}
        </button>
      </div>

      {/* FORMULÁRIO DE CRIAÇÃO COM TEMPLATES POR NICHO */}
      {creating && (
        <form
          onSubmit={handleCreateSubmit}
          className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border-2 border-emerald-500/40 space-y-5 shadow-xl"
        >
          <div>
            <h3 className="font-bold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" /> 1. Escolha um Template Pronto de Alta Conversão
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Mais de 20 tipos de comércios e empresas já pré-configurados com os menus exatos na lateral (com ou sem Agenda, PDV, Comandas e Cupons):
            </p>

            {/* Filtro por Setor Comercial */}
            <div className="flex flex-wrap gap-1.5 mt-3">
              {[
                { id: 'all', label: `Todos os Ramos (${templateList.length})` },
                { id: 'comercio', label: 'Lojas & Varejo (Sem Agenda)' },
                { id: 'alimentacao', label: 'Alimentação, Mercado & Delivery' },
                { id: 'saude_beleza', label: 'Saúde, Beleza, Ótica & Academia' },
                { id: 'servicos_auto', label: 'Oficinas, Imóveis, Jurídico & Turismo' },
                { id: 'educacao_b2b', label: 'Atacado B2B, Cursos & Outros' }
              ].map(sec => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSectorFilter(sec.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                    sectorFilter === sec.id
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 max-h-[420px] overflow-y-auto pr-1">
              {templateList
                .filter(tpl => sectorFilter === 'all' || tpl.group === sectorFilter)
                .map(tpl => {
                const Icon = TEMPLATE_ICONS[tpl.id] || Store;
                const selected = newComp.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleChooseTemplate(tpl)}
                    className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between gap-2 ${
                      selected
                        ? 'bg-emerald-500/15 border-emerald-500 ring-1 ring-emerald-500'
                        : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                        style={{ backgroundColor: tpl.color || '#10b981' }}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${
                            tpl.bookingConfig?.enabled === false
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                          }`}
                        >
                          {tpl.bookingConfig?.enabled === false ? 'Sem Agenda' : 'Com Agenda'}
                        </span>
                        {selected && (
                          <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="font-bold text-xs leading-snug">{tpl.label}</div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-3">{tpl.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-bold text-sm mb-3">2. Dados Principais desta Nova Empresa</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-emerald-400">
                  Nome da Empresa / Loja *
                </label>
                <input
                  required
                  value={newComp.name}
                  onChange={e => setNewComp({ ...newComp, name: e.target.value })}
                  placeholder="Ex: Pizzaria Bella Napoli / Loja Fashion"
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-sm font-bold"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Nome do(a) Vendedor(a) Virtual (IA)</label>
                <input
                  value={newComp.attendantName}
                  onChange={e => setNewComp({ ...newComp, attendantName: e.target.value })}
                  placeholder="Ex: Camila, Lucas, Sofia..."
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Ramo / Nicho</label>
                <input
                  value={newComp.businessNiche}
                  onChange={e => setNewComp({ ...newComp, businessNiche: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">
                  Chave PIX desta Empresa (CPF, CNPJ, E-mail, Celular)
                </label>
                <input
                  value={newComp.pixKey}
                  onChange={e => setNewComp({ ...newComp, pixKey: e.target.value })}
                  placeholder="Ex: pix@minhaloja.com.br"
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-sm font-mono"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Cidade (para o QR Code PIX)</label>
                <input
                  value={newComp.merchantCity}
                  onChange={e => setNewComp({ ...newComp, merchantCity: e.target.value })}
                  placeholder="SAO PAULO"
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400">Cor da Marca / Widget</label>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="color"
                    value={newComp.color}
                    onChange={e => setNewComp({ ...newComp, color: e.target.value })}
                    className="h-10 w-14 rounded-lg cursor-pointer bg-transparent border border-slate-700"
                  />
                  <span className="text-xs font-mono text-slate-400">{newComp.color}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/20"
            >
              <Check className="w-4 h-4" /> Criar Empresa e Abrir Painel Dela
            </button>
          </div>
        </form>
      )}

      {/* LISTA DE EMPRESAS CADASTRADAS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {companies.map(comp => {
          const isCurrent = comp.id === activeCompanyId;
          const wa = waStates[comp.id] || { status: 'disconnected' };
          const waConnected = wa.status === 'connected';

          return (
            <div
              key={comp.id}
              className={`p-5 rounded-2xl border transition flex flex-col justify-between gap-4 ${
                isCurrent
                  ? 'bg-indigo-500/10 dark:bg-slate-900 border-2 border-emerald-500 shadow-lg shadow-emerald-500/10'
                  : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-bold shadow shrink-0"
                      style={{ backgroundColor: comp.color || '#10b981' }}
                    >
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-extrabold text-base">{comp.name}</h3>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-extrabold uppercase">
                            Editando Agora
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        {comp.niche} • Atendente IA: <strong>{comp.attendantName}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleCompanyBot(comp.id, !comp.autoReply)}
                      title={
                        comp.autoReply
                          ? 'Pausar respostas automáticas desta empresa'
                          : 'Ativar respostas automáticas desta empresa'
                      }
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition ${
                        comp.autoReply
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {comp.autoReply ? 'IA Ativa' : 'Pausada'}
                    </button>

                    {companies.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Tem certeza que deseja remover a empresa "${comp.name}" e seus dados?`
                            )
                          ) {
                            onDeleteCompany(comp.id);
                          }
                        }}
                        className="p-1.5 rounded-xl hover:bg-rose-500/20 text-rose-400 transition"
                        title="Excluir empresa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* INDICADORES DA EMPRESA */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="p-2.5 rounded-xl bg-white/60 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Smartphone className="w-3 h-3" /> WhatsApp
                    </div>
                    <div
                      className={`text-xs font-bold mt-0.5 truncate ${
                        waConnected ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {waConnected ? `+${wa.meNumber}` : 'Sem QR conectado'}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white/60 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <ShoppingBag className="w-3 h-3" /> Catálogo
                    </div>
                    <div className="text-xs font-bold mt-0.5 text-indigo-400">
                      {comp.productsCount} {comp.productsCount === 1 ? 'item ativo' : 'itens ativos'}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white/60 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Users className="w-3 h-3" /> Leads CRM
                    </div>
                    <div className="text-xs font-bold mt-0.5 text-emerald-400">
                      {comp.leadsCount} leads
                    </div>
                  </div>
                </div>
              </div>

              {/* AÇÕES RÁPIDAS */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                {!isCurrent ? (
                  <button
                    type="button"
                    onClick={() => onSelectCompany(comp.id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    Selecionar & Configurar <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span className="flex-1 py-2 px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5">
                    <Check className="w-3.5 h-3.5" /> Painel focado nesta empresa
                  </span>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    if (!isCurrent) await onSelectCompany(comp.id);
                    onNavigate?.('sales');
                  }}
                  className="py-2 px-3 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1"
                  title="Editar Catálogo e PIX desta empresa"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" /> {comp.salesLabel || 'Catálogo & PIX'}
                </button>

                {comp.hasOrders !== false && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!isCurrent) await onSelectCompany(comp.id);
                      onNavigate?.('orders');
                    }}
                    className="py-2 px-3 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1"
                    title="Abrir Pedidos, PDV, Cupons e Vitrine Online desta loja"
                  >
                    <ClipboardList className="w-3.5 h-3.5 text-pink-400" /> {comp.ordersLabel || 'Pedidos & PDV'}
                  </button>
                )}

                {comp.hasTechOs && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!isCurrent) await onSelectCompany(comp.id);
                      onNavigate?.('tech_os');
                    }}
                    className="py-2 px-3 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1"
                    title="Abrir Bancada Técnica (OS) e Montador de PC Gamer desta loja"
                  >
                    <Wrench className="w-3.5 h-3.5 text-sky-400" /> {comp.techOsLabel || 'Bancada / OS'}
                  </button>
                )}

                {comp.hasAgenda !== false ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!isCurrent) await onSelectCompany(comp.id);
                      onNavigate?.('agenda');
                    }}
                    className="py-2 px-3 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1"
                    title="Abrir Agenda de Consultas e Atendimentos desta empresa"
                  >
                    <Calendar className="w-3.5 h-3.5 text-amber-400" /> {comp.agendaLabel || 'Agenda'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!isCurrent) await onSelectCompany(comp.id);
                      onOpenMenusConfig?.();
                    }}
                    className="py-2 px-3 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1"
                    title="Personalizar quais menus aparecem nesta loja"
                  >
                    <Sliders className="w-3.5 h-3.5 text-emerald-400" /> Menus
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    if (!isCurrent) await onSelectCompany(comp.id);
                    onNavigate?.('whatsapp');
                  }}
                  className="py-2 px-3 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1"
                  title="Conectar QR Code do WhatsApp exclusivo desta empresa"
                >
                  <QrCode className="w-3.5 h-3.5 text-indigo-400" /> WhatsApp QR
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

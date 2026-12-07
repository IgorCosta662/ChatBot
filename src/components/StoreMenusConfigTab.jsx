import React, { useEffect, useState } from 'react';
import {
  Sliders,
  Check,
  Sparkles,
  MessageSquare,
  LayoutGrid,
  Smartphone,
  Zap,
  GitBranch,
  ShoppingBag,
  Calendar,
  Inbox,
  BookOpen,
  Globe,
  Truck,
  Store,
  PackageCheck,
  Save,
  Eye,
  EyeOff,
  ClipboardList,
  Wrench
} from 'lucide-react';

const MENU_ITEMS_META = [
  {
    id: 'whatsapp',
    label: 'WhatsApp QR',
    desc: 'Conexão direta via QR Code e disparo de teste',
    icon: Smartphone
  },
  {
    id: 'inbox',
    label: 'Inbox Ao Vivo & CRM',
    desc: 'Atendimento humano (Takeover) e funil de leads',
    icon: Inbox
  },
  {
    id: 'sales',
    label: 'Catálogo, Vendas & PIX',
    desc: 'Produtos, categorias, gerador PIX e campanhas',
    icon: ShoppingBag
  },
  {
    id: 'orders',
    label: 'Pedidos, PDV, Cupons & Vitrine Online',
    desc: 'Comandas 80mm, frente de caixa, cupons, cashback e link /loja',
    icon: ClipboardList
  },
  {
    id: 'tech_os',
    label: 'Bancada Técnica (OS) & Montador de PC Gamer',
    desc: 'Ordens de Serviço #5001, laudo 2 vias e Monte seu PC (ative p/ Informática / Assistência)',
    icon: Wrench
  },
  {
    id: 'agenda',
    label: 'Agenda de Horários / Consultas',
    desc: 'Desative para lojas de suplementos, roupas ou delivery!',
    icon: Calendar,
    highlightWarning: true
  },
  {
    id: 'manychat',
    label: 'Funis ManyChat',
    desc: 'Automações de comentários, Direct, tags e links p/ Bio',
    icon: GitBranch
  },
  {
    id: 'bots',
    label: 'Central de Bots',
    desc: 'Liga/desliga rápido de todos os robôs e logs',
    icon: Zap
  },
  {
    id: 'multiscreen',
    label: 'Monitor Multi-Telas',
    desc: 'Painel simultâneo de canais lado a lado',
    icon: LayoutGrid
  },
  {
    id: 'studio',
    label: 'Chat Studio IA & Canvas',
    desc: 'Chat estilo ChatGPT com voz, arquivos e preview HTML',
    icon: MessageSquare
  },
  {
    id: 'personas',
    label: 'Agentes / Personas & Prompts',
    desc: 'Criação de especialistas de IA e comandos /atalho',
    icon: Sparkles
  },
  {
    id: 'knowledge',
    label: 'Base de Conhecimento (RAG)',
    desc: 'Treinamento com PDFs, tabelas CSV e regras comerciais',
    icon: BookOpen
  },
  {
    id: 'channels',
    label: 'Widget p/ Site & API',
    desc: 'Balão flutuante para sites, Telegram, Discord e API REST',
    icon: Globe
  }
];

const FALLBACK_PRESETS = {
  suplementos_loja: {
    id: 'suplementos_loja',
    label: 'Loja de Suplementos & Fitness (Sem Agenda)',
    badge: 'Sem Agenda • Foco Produtos & Combos',
    description:
      'Oculta a Agenda automaticamente e ativa Catálogo por Categoria, Frete Grátis, Motoboy, escolha de Sabor e PIX.',
    menuLabels: { sales: 'Produtos & PIX', agenda: 'Agenda' },
    enabledMenus: {
      studio: true,
      multiscreen: true,
      whatsapp: true,
      bots: true,
      manychat: true,
      sales: true,
      agenda: false,
      inbox: true,
      personas: true,
      knowledge: true,
      channels: true,
      settings: true
    }
  },
  varejo_ecommerce: {
    id: 'varejo_ecommerce',
    label: 'Loja de Roupas, Eletrônicos ou Varejo (Sem Agenda)',
    badge: 'Sem Agenda • E-commerce & Varejo',
    description: 'Ideal para lojas de moda, calçados, cosméticos e variedades sem agendamento.',
    menuLabels: { sales: 'Catálogo & PIX', agenda: 'Agenda' },
    enabledMenus: {
      studio: true,
      multiscreen: true,
      whatsapp: true,
      bots: true,
      manychat: true,
      sales: true,
      agenda: false,
      inbox: true,
      personas: true,
      knowledge: true,
      channels: true,
      settings: true
    }
  },
  delivery_cardapio: {
    id: 'delivery_cardapio',
    label: 'Delivery, Hamburgueria, Pizzaria ou Açaí (Sem Agenda)',
    badge: 'Sem Agenda • Cardápio & Pedidos',
    description: 'Muda o menu para "Cardápio & PIX" e foca em pedidos rápidos e entrega.',
    menuLabels: { sales: 'Cardápio & PIX', agenda: 'Reservas' },
    enabledMenus: {
      studio: true,
      multiscreen: true,
      whatsapp: true,
      bots: true,
      manychat: true,
      sales: true,
      agenda: false,
      inbox: true,
      personas: false,
      knowledge: true,
      channels: true,
      settings: true
    }
  },
  clinica_consultorio: {
    id: 'clinica_consultorio',
    label: 'Clínica, Consultório ou Estética (Com Agenda)',
    badge: 'Com Agenda de Consultas',
    description: 'Ativa "Consultas" e "Procedimentos" com marcação automática de horários.',
    menuLabels: { sales: 'Procedimentos', agenda: 'Consultas' },
    enabledMenus: {
      studio: true,
      multiscreen: true,
      whatsapp: true,
      bots: true,
      manychat: true,
      sales: true,
      agenda: true,
      inbox: true,
      personas: true,
      knowledge: true,
      channels: true,
      settings: true
    }
  },
  lojista_simplificado: {
    id: 'lojista_simplificado',
    label: 'Modo Lojista Enxuto (Painel Limpo p/ Cliente Leigo)',
    badge: 'Apenas Menus Essenciais • Sem Agenda',
    description:
      'Esconde abas técnicas avançadas e Agenda, deixando só WhatsApp, Produtos & PIX, Inbox, ManyChat e Bots!',
    menuLabels: { sales: 'Produtos & PIX', agenda: 'Agenda' },
    enabledMenus: {
      studio: false,
      multiscreen: false,
      whatsapp: true,
      bots: true,
      manychat: true,
      sales: true,
      agenda: false,
      inbox: true,
      personas: false,
      knowledge: false,
      channels: false,
      settings: true
    }
  },
  full_pro: {
    id: 'full_pro',
    label: 'Modo Completo Agência PRO (Todos os 12 Menus)',
    badge: '100% dos Módulos Liberados',
    description: 'Exibe todos os 12 módulos da plataforma simultaneamente.',
    menuLabels: { sales: 'Vendas & PIX', agenda: 'Agenda' },
    enabledMenus: {
      studio: true,
      multiscreen: true,
      whatsapp: true,
      bots: true,
      manychat: true,
      sales: true,
      agenda: true,
      inbox: true,
      personas: true,
      knowledge: true,
      channels: true,
      settings: true
    }
  }
};

export default function StoreMenusConfigTab({ db, onSaveStoreConfig, onShowSaved }) {
  const presetsMap = db.storeMenuPresets || FALLBACK_PRESETS;
  const presetList = Object.values(presetsMap);

  const [cfg, setCfg] = useState(() => ({
    presetId: db.storeConfig?.presetId || 'full_pro',
    menuLabels: {
      sales: db.storeConfig?.menuLabels?.sales || 'Vendas & PIX',
      orders: db.storeConfig?.menuLabels?.orders || 'Pedidos & PDV',
      tech_os: db.storeConfig?.menuLabels?.tech_os || 'Bancada / OS',
      agenda: db.storeConfig?.menuLabels?.agenda || 'Agenda'
    },
    enabledMenus: {
      studio: true,
      multiscreen: true,
      whatsapp: true,
      bots: true,
      manychat: true,
      sales: true,
      orders: true,
      tech_os: false,
      agenda: true,
      inbox: true,
      personas: true,
      knowledge: true,
      channels: true,
      ...(db.storeConfig?.enabledMenus || {}),
      settings: true
    },
    operations: {
      hasDelivery: true,
      deliveryRegionAndTime: 'Envio para todo o Brasil e entrega local',
      freeShippingThreshold: 0,
      allowStorePickup: true,
      pickupInstructions: 'Retirada rápida no balcão',
      askDeliveryAddressOnBuy: true,
      autoSuggestCombos: true,
      orderVariationQuestion: '',
      ...(db.storeConfig?.operations || {})
    }
  }));

  const [applyingId, setApplyingId] = useState('');

  useEffect(() => {
    if (!db.storeConfig) return;
    setCfg(prev => ({
      ...prev,
      ...db.storeConfig,
      menuLabels: {
        sales: db.storeConfig?.menuLabels?.sales || 'Vendas & PIX',
        orders: db.storeConfig?.menuLabels?.orders || 'Pedidos & PDV',
        tech_os: db.storeConfig?.menuLabels?.tech_os || 'Bancada / OS',
        agenda: db.storeConfig?.menuLabels?.agenda || 'Agenda'
      },
      enabledMenus: {
        ...prev.enabledMenus,
        ...(db.storeConfig?.enabledMenus || {}),
        settings: true
      },
      operations: {
        ...prev.operations,
        ...(db.storeConfig?.operations || {})
      }
    }));
  }, [db.storeConfig]);

  const handleApplyPreset = async preset => {
    setApplyingId(preset.id);
    try {
      await onSaveStoreConfig({
        presetId: preset.id,
        applyPreset: true
      });
      onShowSaved?.();
    } finally {
      setApplyingId('');
    }
  };

  const toggleMenu = menuId => {
    setCfg(prev => ({
      ...prev,
      presetId: 'custom',
      enabledMenus: {
        ...prev.enabledMenus,
        [menuId]: !prev.enabledMenus[menuId],
        settings: true
      }
    }));
  };

  const updateOperation = (key, val) => {
    setCfg(prev => ({
      ...prev,
      operations: {
        ...prev.operations,
        [key]: val
      }
    }));
  };

  const handleSaveManual = async () => {
    await onSaveStoreConfig(cfg);
    onShowSaved?.();
  };

  const activeCount = MENU_ITEMS_META.filter(m => cfg.enabledMenus?.[m.id] !== false).length + 1;

  return (
    <div className="space-y-6">
      {/* 1. PRESETS PRÉ-DEFINIDOS POR TIPO DE LOJA (1 CLIQUE) */}
      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" /> 1. Perfis Pré-Definidos por Tipo de Loja (1 Clique)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Escolha o tipo da loja para configurar automaticamente quais menus aparecem na barra lateral (ex: ocultar <strong>Agenda</strong> em loja de suplementos/roupas) e ajustar o comportamento do vendedor virtual!
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold shrink-0">
            {activeCount} de 14 menus visíveis
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {presetList.map(preset => {
            const isSelected = cfg.presetId === preset.id;
            const hasAgenda = preset.enabledMenus?.agenda !== false;

            return (
              <div
                key={preset.id}
                className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 transition ${
                  isSelected
                    ? 'bg-emerald-500/10 border-2 border-emerald-500 shadow-lg shadow-emerald-500/10'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        hasAgenda
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {preset.badge || (hasAgenda ? 'Com Agenda' : 'Sem Agenda')}
                    </span>
                    {isSelected && (
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Ativo
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-xs sm:text-sm leading-snug">{preset.label}</h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{preset.description}</p>
                </div>

                <button
                  type="button"
                  disabled={applyingId === preset.id}
                  onClick={() => handleApplyPreset(preset)}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    isSelected
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 hover:bg-indigo-600 text-slate-700 dark:text-slate-200 hover:text-white'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {applyingId === preset.id
                    ? 'Aplicando...'
                    : isSelected
                    ? 'Reaplicar Padrão deste Perfil'
                    : 'Usar este Perfil na Loja'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. CONTROLE FINO DE CADA MENU DA BARRA LATERAL + RÓTULOS */}
      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" /> 2. Escolher Manualmente o que Aparece no Menu Lateral
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Ligue ou desligue qualquer módulo. Ao desligar a <strong>Agenda</strong>, ela some do menu lateral e a IA também para de oferecer agendamentos aos clientes!
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveManual}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-1.5 shrink-0"
          >
            <Save className="w-4 h-4" /> Salvar Menus & Regras da Loja
          </button>
        </div>

        {/* Rótulos Customizados */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div>
            <label className="text-xs font-semibold text-emerald-400">
              Nome do Menu de Catálogo / Vendas
            </label>
            <input
              value={cfg.menuLabels?.sales || ''}
              onChange={e =>
                setCfg({
                  ...cfg,
                  menuLabels: { ...cfg.menuLabels, sales: e.target.value }
                })
              }
              placeholder="Ex: Produtos & PIX / Hardware"
              className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-700 text-xs font-bold"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-amber-400">
              Nome do Menu de Pedidos / PDV
            </label>
            <input
              value={cfg.menuLabels?.orders || ''}
              onChange={e =>
                setCfg({
                  ...cfg,
                  menuLabels: { ...cfg.menuLabels, orders: e.target.value }
                })
              }
              placeholder="Ex: Pedidos & PDV / Comandas"
              className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-700 text-xs font-bold"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-indigo-400">
              Nome do Menu de Informática / OS
            </label>
            <input
              value={cfg.menuLabels?.tech_os || ''}
              onChange={e =>
                setCfg({
                  ...cfg,
                  menuLabels: { ...cfg.menuLabels, tech_os: e.target.value }
                })
              }
              placeholder="Ex: Bancada / OS / Monte seu PC"
              className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-700 text-xs font-bold"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-sky-400">
              Nome do Menu de Agenda (quando ativado)
            </label>
            <input
              value={cfg.menuLabels?.agenda || ''}
              onChange={e =>
                setCfg({
                  ...cfg,
                  menuLabels: { ...cfg.menuLabels, agenda: e.target.value }
                })
              }
              placeholder="Ex: Agenda / Consultas / Horários"
              className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-700 text-xs font-bold"
            />
          </div>
        </div>

        {/* Grade de Switches dos Menus */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {MENU_ITEMS_META.map(item => {
            const Icon = item.icon;
            const enabled = cfg.enabledMenus?.[item.id] !== false;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleMenu(item.id)}
                className={`p-3.5 rounded-xl border text-left flex items-start justify-between gap-3 transition ${
                  enabled
                    ? 'bg-indigo-500/10 border-indigo-500/40 text-slate-900 dark:text-white'
                    : 'bg-slate-100 dark:bg-slate-950/60 border-slate-300 dark:border-slate-800 opacity-65'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      enabled ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      {item.label}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.desc}</p>
                  </div>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 flex items-center gap-1 ${
                    enabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  {enabled ? 'Visível' : 'Oculto'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. REGRAS OPERACIONAIS EXTRAS DA LOJA (LOGÍSTICA, FRETE GRÁTIS, SABOR/TAMANHO) */}
      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <Truck className="w-4 h-4 text-amber-400" /> 3. Regras Comerciais & Logística da Loja (Usadas pela IA no Fechamento)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure frete grátis, entrega motoboy/correios, retirada na loja e perguntas automáticas de variação (ex: sabor do suplemento, tamanho da roupa ou ponto do lanche).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.operations?.hasDelivery !== false}
                onChange={e => updateOperation('hasDelivery', e.target.checked)}
                className="w-4 h-4 accent-emerald-500"
              />
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-emerald-400" /> Trabalha com Entrega (Motoboy / Correios / Transportadora)
              </span>
            </label>

            <div>
              <label className="text-[11px] text-slate-400">Região e Prazo de Entrega</label>
              <input
                value={cfg.operations?.deliveryRegionAndTime || ''}
                onChange={e => updateOperation('deliveryRegionAndTime', e.target.value)}
                placeholder="Ex: Motoboy no mesmo dia na cidade e Correios p/ todo o Brasil"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-400">
                Valor Mínimo p/ Frete Grátis em R$ (0 = desativado)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={cfg.operations?.freeShippingThreshold ?? 0}
                onChange={e => updateOperation('freeShippingThreshold', Number(e.target.value || 0))}
                placeholder="Ex: 199"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-emerald-300"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.operations?.allowStorePickup !== false}
                onChange={e => updateOperation('allowStorePickup', e.target.checked)}
                className="w-4 h-4 accent-indigo-500"
              />
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-indigo-400" /> Permite Retirada Presencial no Balcão / Loja
              </span>
            </label>

            <div>
              <label className="text-[11px] text-slate-400">Instruções de Retirada</label>
              <input
                value={cfg.operations?.pickupInstructions || ''}
                onChange={e => updateOperation('pickupInstructions', e.target.value)}
                placeholder="Ex: Retirada liberada em 15 minutos após confirmação do PIX"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
              />
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={cfg.operations?.askDeliveryAddressOnBuy !== false}
                onChange={e => updateOperation('askDeliveryAddressOnBuy', e.target.checked)}
                className="w-4 h-4 accent-emerald-500"
              />
              <span className="text-xs font-semibold text-slate-300">
                Pedir endereço completo + CEP automaticamente quando o cliente pedir o PIX
              </span>
            </label>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4" /> Pergunta Automática de Variação / Detalhe do Produto ao Fechar Pedido
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
              <input
                type="checkbox"
                checked={cfg.operations?.autoSuggestCombos !== false}
                onChange={e => updateOperation('autoSuggestCombos', e.target.checked)}
                className="w-4 h-4 accent-emerald-500"
              />
              Incentivar Combos p/ aumentar ticket médio
            </label>
          </div>

          <input
            value={cfg.operations?.orderVariationQuestion || ''}
            onChange={e => updateOperation('orderVariationQuestion', e.target.value)}
            placeholder="Ex: Qual sabor de Whey você prefere (Chocolate, Morango ou Baunilha)? / Qual tamanho (P, M, G)?"
            className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSaveManual}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-2"
          >
            <Save className="w-4 h-4" /> Aplicar e Salvar Configurações da Loja
          </button>
        </div>
      </div>
    </div>
  );
}

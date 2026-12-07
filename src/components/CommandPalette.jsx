import React, { useEffect, useState } from 'react';
import { Search, Zap, MessageSquare, Smartphone, ShoppingBag, Inbox, Settings, Calendar, ClipboardList, Wrench, X } from 'lucide-react';

export default function CommandPalette({
  open,
  onClose,
  db,
  onNavigate,
  onSelectConversation,
  onToggleBot,
  onCreateConversation
}) {
  const [q, setQ] = useState('');

  useEffect(() => {
    if (open) setQ('');
  }, [open]);

  if (!open) return null;

  const enabledMenus = db.storeConfig?.enabledMenus || {};
  const isEnabled = id => id === 'settings' || enabledMenus[id] !== false;

  const actions = [
    ...(isEnabled('studio')
      ? [
          {
            id: 'act-new-chat',
            label: 'Iniciar Nova Conversa no Chat Studio',
            group: 'Ações Rápidas',
            icon: MessageSquare,
            run: () => onCreateConversation()
          }
        ]
      : []),
    {
      id: 'act-bots-on',
      label: 'Ligar TODOS os Bots no Automático 24/7',
      group: 'Controle de Bots',
      icon: Zap,
      run: () => onToggleBot('all', true)
    },
    {
      id: 'act-bots-off',
      label: 'Pausar Respostas Automáticas de Todos os Bots',
      group: 'Controle de Bots',
      icon: Zap,
      run: () => onToggleBot('all', false)
    },
    ...(isEnabled('bots')
      ? [
          {
            id: 'nav-bots',
            label: 'Abrir Central de Acionamento de Bots (WhatsApp / Instagram / Telegram)',
            group: 'Navegação',
            icon: Zap,
            run: () => onNavigate('bots')
          }
        ]
      : []),
    ...(isEnabled('whatsapp')
      ? [
          {
            id: 'nav-wa',
            label: 'Abrir QR Code Direto do WhatsApp',
            group: 'Navegação',
            icon: Smartphone,
            run: () => onNavigate('whatsapp')
          }
        ]
      : []),
    ...(isEnabled('sales')
      ? [
          {
            id: 'nav-sales',
            label: `Abrir ${db.storeConfig?.menuLabels?.sales || 'Catálogo, Vendas & PIX'}`,
            group: 'Navegação',
            icon: ShoppingBag,
            run: () => onNavigate('sales')
          }
        ]
      : []),
    ...(isEnabled('orders')
      ? [
          {
            id: 'nav-orders',
            label: `Abrir ${db.storeConfig?.menuLabels?.orders || 'Pedidos, PDV, Cupons & Vitrine Online'}`,
            group: 'Navegação',
            icon: ClipboardList,
            run: () => onNavigate('orders')
          }
        ]
      : []),
    ...(isEnabled('tech_os')
      ? [
          {
            id: 'nav-tech-os',
            label: `Abrir ${db.storeConfig?.menuLabels?.tech_os || 'Bancada Técnica (OS) & Montador de PC Gamer'}`,
            group: 'Navegação',
            icon: Wrench,
            run: () => onNavigate('tech_os')
          }
        ]
      : []),
    ...(isEnabled('agenda')
      ? [
          {
            id: 'nav-agenda',
            label: `Abrir ${db.storeConfig?.menuLabels?.agenda || 'Agenda de Consultas & Horários'}`,
            group: 'Navegação',
            icon: Calendar,
            run: () => onNavigate('agenda')
          }
        ]
      : []),
    ...(isEnabled('inbox')
      ? [
          {
            id: 'nav-inbox',
            label: 'Abrir Inbox Ao Vivo & Kanban CRM de Leads',
            group: 'Navegação',
            icon: Inbox,
            run: () => onNavigate('inbox')
          }
        ]
      : []),
    {
      id: 'nav-settings',
      label: 'Configurar Empresa, Menus da Loja & Chaves de IA',
      group: 'Navegação',
      icon: Settings,
      run: () => onNavigate('settings')
    },
    ...(isEnabled('studio')
      ? (db.conversations || []).map(c => ({
          id: `conv-${c.id}`,
          label: `Conversa: ${c.title}`,
          group: 'Conversas Recentes',
          icon: MessageSquare,
          run: () => {
            onSelectConversation(c.id);
            onNavigate('studio');
          }
        }))
      : [])
  ];

  const filtered = actions.filter(a =>
    a.label.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-start justify-center pt-20 px-4"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800">
          <Search className="w-5 h-5 text-indigo-400" />
          <input
            autoFocus
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && filtered[0]) {
                filtered[0].run();
                onClose();
              }
            }}
            placeholder="Digite o que deseja fazer ou buscar... (Enter executa)"
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.run();
                  onClose();
                }}
                className="w-full px-3 py-2.5 rounded-xl hover:bg-indigo-600/20 flex items-center justify-between text-left text-xs transition"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <Icon className="w-4 h-4 text-indigo-400 shrink-0" />
                  {item.label}
                </span>
                <span className="text-[10px] text-slate-500">{item.group}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

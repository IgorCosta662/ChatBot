import React, { useMemo, useState } from 'react';
import {
  Wrench,
  Cpu,
  Plus,
  Search,
  Printer,
  Send,
  Trash2,
  Edit3,
  CheckCircle2,
  Clock,
  AlertCircle,
  Copy,
  ShoppingCart,
  QrCode,
  ShieldCheck,
  Monitor,
  HardDrive,
  Check,
  X
} from 'lucide-react';

const OS_STATUS_META = {
  received: {
    label: 'Na Bancada / Recebido',
    cls: 'bg-slate-500/15 text-slate-300 border-slate-500/30'
  },
  diagnosing: {
    label: 'Em Diagnóstico Técnico',
    cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30'
  },
  waiting_approval: {
    label: 'Aguardando Aprovação',
    cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30'
  },
  approved_repair: {
    label: 'Aprovado / Em Reparo',
    cls: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
  },
  ready: {
    label: 'Pronto p/ Retirada',
    cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
  },
  delivered: {
    label: 'Entregue c/ Garantia',
    cls: 'bg-teal-500/15 text-teal-300 border-teal-500/30'
  },
  cancelled: {
    label: 'Sem Reparo / Cancelado',
    cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30'
  }
};

const DEVICE_TYPES = [
  'Notebook',
  'PC Gamer / Desktop',
  'Placa de Vídeo (GPU) / Hardware',
  'Console (PS5 / Xbox / Switch)',
  'Monitor / All-in-One',
  'Impressora / Periférico',
  'MacBook / Apple',
  'Servidor / Estação de Trabalho',
  'Smartphone / Tablet'
];

const PC_SLOTS = [
  { key: 'cpu', label: 'Processador (CPU)', hint: 'Ex: Ryzen 7 5700X3D / Core i5-14400F' },
  { key: 'motherboard', label: 'Placa-Mãe', hint: 'Ex: B550M Aorus Elite / B760M' },
  { key: 'cooler', label: 'Water Cooler / Air Cooler', hint: 'Ex: Water Cooler 240mm ARGB' },
  { key: 'ram', label: 'Memória RAM', hint: 'Ex: 16GB DDR4 3200MHz ou DDR5 (use Qtd 2 p/ Dual Channel)' },
  { key: 'gpu', label: 'Placa de Vídeo (GPU)', hint: 'Ex: RTX 4060 8GB / RX 7600' },
  { key: 'storage', label: 'SSD NVMe / Armazenamento', hint: 'Ex: SSD NVMe 1TB PCIe 4.0' },
  { key: 'psu', label: 'Fonte Real (PSU)', hint: 'Ex: Fonte 650W 80 Plus Bronze PFC Ativo' },
  { key: 'case', label: 'Gabinete Gamer & Fans', hint: 'Ex: Gabinete Aquário c/ 4 Fans ARGB' },
  { key: 'extra', label: 'Monitor / Periféricos / Montagem', hint: 'Ex: Montagem Profissional + BIOS + Windows 11' }
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBRL(v) {
  return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const EMPTY_OS_FORM = {
  id: null,
  customerName: '',
  customerPhone: '',
  deviceType: 'Notebook',
  brandModel: '',
  serialNumber: '',
  accessories: 'Fonte/carregador original',
  devicePassword: '',
  reportedIssue: '',
  technicalReport: '',
  partsTotal: '',
  laborTotal: '',
  warrantyDays: 90,
  status: 'received',
  notifyWhatsApp: true
};

export default function TechServiceOrdersView({
  db,
  onSaveServiceOrder,
  onUpdateServiceOrder,
  onDeleteServiceOrder,
  onCreateOrder
}) {
  const serviceOrders = db.serviceOrders || [];
  const catalog = (db.catalog || []).filter(i => i.active !== false);
  const companyName = db.settings?.companyName || 'Informática & Assistência Técnica';

  const defaultTab =
    db.storeConfig?.presetId === 'informatica_gamer_vendas' ? 'pc_builder' : 'os_bench';
  const [tab, setTab] = useState(defaultTab);

  // Estado da aba de Ordens de Serviço
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [autoNotifyOnStatusChange, setAutoNotifyOnStatusChange] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [osForm, setOsForm] = useState(EMPTY_OS_FORM);
  const [savingOs, setSavingOs] = useState(false);

  // Estado do Montador de PC Gamer
  const [pcClientName, setPcClientName] = useState('');
  const [pcClientPhone, setPcClientPhone] = useState('');
  const [pixDiscountPct, setPixDiscountPct] = useState(10);
  const [installmentsCount, setInstallmentsCount] = useState(12);
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [createdPcOrder, setCreatedPcOrder] = useState(null);
  const [slots, setSlots] = useState(() =>
    PC_SLOTS.reduce((acc, s) => {
      acc[s.key] = { catalogId: '', name: '', unitPrice: '', qty: 1 };
      return acc;
    }, {})
  );

  // KPIs de Bancada
  const kpis = useMemo(() => {
    const inBench = serviceOrders.filter(o =>
      ['received', 'diagnosing', 'approved_repair'].includes(o.status)
    ).length;
    const waiting = serviceOrders.filter(o => o.status === 'waiting_approval').length;
    const ready = serviceOrders.filter(o => o.status === 'ready').length;
    const revenue = serviceOrders
      .filter(o => o.status === 'ready' || o.status === 'delivered')
      .reduce((acc, o) => acc + Number(o.total || 0), 0);
    return { inBench, waiting, ready, revenue };
  }, [serviceOrders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return serviceOrders.filter(os => {
      if (statusFilter === 'bench') {
        if (!['received', 'diagnosing'].includes(os.status)) return false;
      } else if (statusFilter !== 'all' && os.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const num = String(os.osNumber || os.number || '');
      return (
        num.includes(q) ||
        (os.customerName || '').toLowerCase().includes(q) ||
        (os.customerPhone || '').toLowerCase().includes(q) ||
        (os.brandModel || '').toLowerCase().includes(q) ||
        (os.serialNumber || '').toLowerCase().includes(q) ||
        (os.reportedIssue || '').toLowerCase().includes(q)
      );
    });
  }, [serviceOrders, statusFilter, search]);

  const openNewOs = () => {
    setOsForm(EMPTY_OS_FORM);
    setShowForm(true);
  };

  const openEditOs = os => {
    setOsForm({
      id: os.id,
      customerName: os.customerName || '',
      customerPhone: os.customerPhone || '',
      deviceType: os.deviceType || 'Notebook',
      brandModel: os.brandModel || '',
      serialNumber: os.serialNumber || '',
      accessories: os.accessories || '',
      devicePassword: os.devicePassword || '',
      reportedIssue: os.reportedIssue || '',
      technicalReport: os.technicalReport || '',
      partsTotal: os.partsTotal ?? '',
      laborTotal: os.laborTotal ?? '',
      warrantyDays: os.warrantyDays ?? 90,
      status: os.status || 'received',
      notifyWhatsApp: autoNotifyOnStatusChange
    });
    setShowForm(true);
  };

  const handleSubmitOs = async e => {
    e.preventDefault();
    if (!osForm.customerName.trim() || !osForm.brandModel.trim()) return;
    setSavingOs(true);
    try {
      const payload = {
        ...osForm,
        partsTotal: Number(osForm.partsTotal || 0),
        laborTotal: Number(osForm.laborTotal || 0),
        warrantyDays: Number(osForm.warrantyDays || 90)
      };
      if (osForm.id) {
        await onUpdateServiceOrder(osForm.id, payload);
      } else {
        await onSaveServiceOrder(payload);
      }
      setShowForm(false);
      setOsForm(EMPTY_OS_FORM);
    } finally {
      setSavingOs(false);
    }
  };

  const handlePrintOs = os => {
    const osNum = os.osNumber || os.number || '5001';
    const statusLabel = OS_STATUS_META[os.status]?.label || os.status;
    const createdStr = os.createdAt
      ? new Date(os.createdAt).toLocaleString('pt-BR')
      : new Date().toLocaleString('pt-BR');
    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>OS #${escapeHtml(osNum)} - ${escapeHtml(companyName)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 18px; font-size: 12px; }
  .copy-box { border: 1.5px solid #222; border-radius: 8px; padding: 14px; margin-bottom: 18px; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #ccc; padding-bottom: 8px; margin-bottom: 10px; }
  .title { font-size: 16px; font-weight: bold; }
  .os-num { font-size: 18px; font-weight: 800; background: #111; color: #fff; padding: 4px 10px; border-radius: 6px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; margin-bottom: 10px; }
  .block { background: #f6f6f6; padding: 8px; border-radius: 6px; margin-bottom: 8px; }
  .totals { display: flex; justify-content: flex-end; gap: 18px; font-size: 13px; font-weight: bold; margin-top: 8px; }
  .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-top: 26px; text-align: center; }
  .sig-line { border-top: 1px solid #333; padding-top: 4px; font-size: 11px; }
  .cut { border-top: 1px dashed #888; margin: 14px 0; text-align: center; font-size: 10px; color: #666; }
  .terms { font-size: 10px; color: #444; margin-top: 6px; line-height: 1.35; }
</style>
</head>
<body>
  ${['1ª VIA — CONTROLE INTERNO DE BANCADA', '2ª VIA — COMPROVANTE DO CLIENTE / GARANTIA']
    .map(
      (via, idx) => `
  <div class="copy-box">
    <div class="header">
      <div>
        <div class="title">${escapeHtml(companyName)}</div>
        <div>${escapeHtml(via)} • Emitido em ${escapeHtml(createdStr)}</div>
      </div>
      <div class="os-num">OS #${escapeHtml(osNum)}</div>
    </div>
    <div class="grid">
      <div><strong>Cliente:</strong> ${escapeHtml(os.customerName)}</div>
      <div><strong>WhatsApp/Tel:</strong> ${escapeHtml(os.customerPhone || '-')}</div>
      <div><strong>Equipamento:</strong> ${escapeHtml(os.deviceType)} — ${escapeHtml(os.brandModel)}</div>
      <div><strong>Nº Série / Service Tag:</strong> ${escapeHtml(os.serialNumber || 'Não informado')}</div>
      <div><strong>Acessórios Deixados:</strong> ${escapeHtml(os.accessories || 'Nenhum')}</div>
      <div><strong>Status Atual:</strong> ${escapeHtml(statusLabel)}</div>
      ${idx === 0 && os.devicePassword ? `<div><strong>Senha / PIN Bancada:</strong> ${escapeHtml(os.devicePassword)}</div>` : ''}
      <div><strong>Garantia do Serviço:</strong> ${escapeHtml(os.warrantyDays || 90)} dias</div>
    </div>
    <div class="block">
      <strong>Defeito Relatado / Solicitação:</strong><br/>
      ${escapeHtml(os.reportedIssue || '-')}
    </div>
    ${
      os.technicalReport
        ? `<div class="block"><strong>Laudo Técnico / Serviço Executado:</strong><br/>${escapeHtml(os.technicalReport)}</div>`
        : ''
    }
    <div class="totals">
      <span>Peças: ${escapeHtml(formatBRL(os.partsTotal || 0))}</span>
      <span>Mão de Obra: ${escapeHtml(formatBRL(os.laborTotal || 0))}</span>
      <span>TOTAL: ${escapeHtml(formatBRL(os.total || 0))}</span>
    </div>
    <div class="terms">
      Condições: O cliente autoriza a análise técnica do equipamento descrito acima. Equipamentos prontos não retirados em até 90 dias após aviso estarão sujeitos a taxa de guarda. A garantia de ${escapeHtml(os.warrantyDays || 90)} dias cobre exclusivamente o serviço/peça substituída, não cobrindo mau uso, quedas, oxidação ou picos elétricos. Acompanhe pelo WhatsApp informando <strong>#${escapeHtml(osNum)}</strong>.
    </div>
    <div class="signatures">
      <div class="sig-line">Assinatura do Responsável Técnico</div>
      <div class="sig-line">Assinatura do Cliente (${escapeHtml(os.customerName)})</div>
    </div>
  </div>
  ${idx === 0 ? '<div class="cut">Recorte aqui</div>' : ''}`
    )
    .join('')}
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=860,height=900');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  };

  const buildWhatsAppOsLink = os => {
    const osNum = os.osNumber || os.number || '5001';
    const cleanPhone = String(os.customerPhone || '').replace(/\D/g, '');
    const fullPhone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    const st = OS_STATUS_META[os.status]?.label || os.status;
    let msg = `Olá *${os.customerName}*! Aqui é da *${companyName}*.\n\n`;
    msg += `*Ordem de Serviço #${osNum}*\n`;
    msg += `Equipamento: *${os.deviceType} ${os.brandModel}*\n`;
    msg += `Status: *${st}*\n`;
    if (os.technicalReport) msg += `Laudo Técnico: ${os.technicalReport}\n`;
    if (Number(os.total) > 0) {
      msg += `Valor Total: *${formatBRL(os.total)}* (Garantia: ${os.warrantyDays || 90} dias)\n`;
    }
    if (os.status === 'waiting_approval') {
      msg += `\nResponda *APROVO* aqui no WhatsApp para autorizar o reparo imediatamente!`;
    }
    return `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`;
  };

  // Cálculo do Montador de PC Gamer
  const pcSummary = useMemo(() => {
    const selectedItems = PC_SLOTS.map(s => {
      const entry = slots[s.key] || { name: '', unitPrice: '', qty: 1 };
      const unitPrice = Number(entry.unitPrice || 0);
      const qty = Math.max(1, Number(entry.qty || 1));
      return {
        slotKey: s.key,
        slotLabel: s.label,
        name: entry.name.trim(),
        unitPrice,
        qty,
        lineTotal: Number((unitPrice * qty).toFixed(2))
      };
    }).filter(i => i.name && i.unitPrice > 0);

    const grossTotal = Number(
      selectedItems.reduce((acc, i) => acc + i.lineTotal, 0).toFixed(2)
    );
    const pct = Math.max(0, Math.min(50, Number(pixDiscountPct || 0)));
    const discountAmount = Number(((grossTotal * pct) / 100).toFixed(2));
    const pixTotal = Number((grossTotal - discountAmount).toFixed(2));
    const inst = Math.max(1, Number(installmentsCount || 12));
    const installmentValue = inst > 0 ? Number((grossTotal / inst).toFixed(2)) : grossTotal;

    return {
      selectedItems,
      grossTotal,
      pct,
      discountAmount,
      pixTotal,
      inst,
      installmentValue
    };
  }, [slots, pixDiscountPct, installmentsCount]);

  const handleSelectCatalogForSlot = (slotKey, catalogId) => {
    if (!catalogId) {
      setSlots(prev => ({
        ...prev,
        [slotKey]: { ...prev[slotKey], catalogId: '', name: '', unitPrice: '' }
      }));
      return;
    }
    const found = catalog.find(c => c.id === catalogId);
    if (!found) return;
    setSlots(prev => ({
      ...prev,
      [slotKey]: {
        ...prev[slotKey],
        catalogId: found.id,
        name: found.name,
        unitPrice: found.price
      }
    }));
  };

  const buildPcQuoteText = () => {
    const lines = [
      `*ORÇAMENTO DE CONFIGURAÇÃO — ${companyName.toUpperCase()}*`,
      pcClientName ? `Cliente: *${pcClientName}*` : null,
      '',
      '*PEÇAS SELECIONADAS:*'
    ].filter(Boolean);

    pcSummary.selectedItems.forEach(item => {
      lines.push(
        `- *${item.slotLabel}:* ${item.qty}x ${item.name} (${formatBRL(item.lineTotal)})`
      );
    });

    lines.push('');
    lines.push(`Valor Tabelado / Cartão: *${formatBRL(pcSummary.grossTotal)}*`);
    lines.push(
      `Parcelamento: até *${pcSummary.inst}x de ${formatBRL(pcSummary.installmentValue)}*`
    );
    if (pcSummary.pct > 0) {
      lines.push(
        `*VALOR À VISTA NO PIX (${pcSummary.pct}% OFF): ${formatBRL(pcSummary.pixTotal)}* (Economia de ${formatBRL(pcSummary.discountAmount)})`
      );
    }
    lines.push('');
    lines.push(
      'Inclui Nota, Garantia das Peças e Testes de Estresse na Bancada. Deseja fechar essa máquina?'
    );
    return lines.join('\n');
  };

  const handleCopyPcQuote = async () => {
    if (pcSummary.selectedItems.length === 0) return;
    await navigator.clipboard.writeText(buildPcQuoteText());
    setCopiedQuote(true);
    setTimeout(() => setCopiedQuote(false), 2500);
  };

  const handleGeneratePcOrder = async () => {
    if (pcSummary.selectedItems.length === 0 || !onCreateOrder) return;
    const orderPayload = {
      customerName: pcClientName.trim() || 'Cliente Monte seu PC',
      customerPhone: pcClientPhone.trim(),
      source: 'pdv_pc_builder',
      deliveryType: 'pickup',
      paymentMethod: 'pix',
      discount: pcSummary.discountAmount,
      notes: 'Setup montado via Montador de PC Gamer',
      items: pcSummary.selectedItems.map(it => ({
        name: `${it.slotLabel}: ${it.name}`,
        qty: it.qty,
        price: it.unitPrice
      }))
    };
    const created = await onCreateOrder(orderPayload);
    const ord = created?.order || created;
    if (ord?.id) {
      setCreatedPcOrder(ord);
    }
  };

  const handlePrintPcQuote = () => {
    if (pcSummary.selectedItems.length === 0) return;
    const rowsHtml = pcSummary.selectedItems
      .map(
        it => `<tr>
          <td>${escapeHtml(it.slotLabel)}</td>
          <td><strong>${escapeHtml(it.name)}</strong></td>
          <td style="text-align:center">${escapeHtml(it.qty)}</td>
          <td style="text-align:right">${escapeHtml(formatBRL(it.unitPrice))}</td>
          <td style="text-align:right"><strong>${escapeHtml(formatBRL(it.lineTotal))}</strong></td>
        </tr>`
      )
      .join('');

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Orçamento PC - ${escapeHtml(companyName)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 28px; font-size: 13px; }
  h1 { margin: 0 0 4px 0; font-size: 20px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th, td { border: 1px solid #ccc; padding: 8px 10px; text-align: left; }
  th { background: #f1f5f9; font-size: 12px; }
  .summary { margin-top: 18px; padding: 14px; border: 2px solid #111; border-radius: 8px; text-align: right; }
  .pix { font-size: 18px; font-weight: 800; color: #047857; margin-top: 6px; }
</style>
</head>
<body>
  <h1>${escapeHtml(companyName)} — Orçamento de Computador / Upgrade</h1>
  <div>Cliente: <strong>${escapeHtml(pcClientName || 'Consumidor')}</strong> ${pcClientPhone ? `• Tel: ${escapeHtml(pcClientPhone)}` : ''} • Data: ${escapeHtml(new Date().toLocaleDateString('pt-BR'))}</div>
  <table>
    <thead>
      <tr><th>Componente</th><th>Descrição da Peça</th><th style="text-align:center">Qtd</th><th style="text-align:right">Unitário</th><th style="text-align:right">Subtotal</th></tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="summary">
    <div>Total Bruto / Cartão: <strong>${escapeHtml(formatBRL(pcSummary.grossTotal))}</strong> (em até ${escapeHtml(pcSummary.inst)}x de ${escapeHtml(formatBRL(pcSummary.installmentValue))})</div>
    <div class="pix">À Vista no PIX (${escapeHtml(pcSummary.pct)}% OFF): ${escapeHtml(formatBRL(pcSummary.pixTotal))}</div>
  </div>
  <p style="font-size:11px;color:#555;margin-top:14px;">Cotação sujeita à disponibilidade de estoque na data do fechamento. Garantia integral das peças conforme fabricante/loja.</p>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;
    const win = window.open('', '_blank', 'width=860,height=800');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  };

  return (
    <div className="flex-1 h-full overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 space-y-6">
      {/* CABEÇALHO E NAVEGAÇÃO INTERNA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400 text-[11px] font-bold mb-1">
            <Cpu className="w-3.5 h-3.5" /> Módulo Especialista p/ Informática, Assistência & PC Gamer
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Bancada Técnica (OS) & Montador de PC Gamer
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Controle Ordens de Serviço com consulta/aprovação automática no WhatsApp (#5001 / APROVO) e monte cotações completas de PCs com PIX e 12x.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('os_bench')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              tab === 'os_bench'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Wrench className="w-4 h-4" />
            Ordens de Serviço (OS) ({serviceOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('pc_builder')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              tab === 'pc_builder'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/25'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Cpu className="w-4 h-4" />
            Montador de PC / Cotação Rápida
          </button>
        </div>
      </div>

      {/* ABA 1: ORDENS DE SERVIÇO DE BANCADA */}
      {tab === 'os_bench' && (
        <div className="space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Equipamentos na Bancada</span>
                <Wrench className="w-4 h-4 text-sky-400" />
              </div>
              <p className="text-2xl font-extrabold mt-1 text-slate-900 dark:text-white">
                {kpis.inBench}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-500/30">
              <div className="flex items-center justify-between text-xs text-amber-400">
                <span>Aguardando Aprovação</span>
                <AlertCircle className="w-4 h-4" />
              </div>
              <p className="text-2xl font-extrabold mt-1 text-amber-400">{kpis.waiting}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-500/30">
              <div className="flex items-center justify-between text-xs text-emerald-400">
                <span>Prontos p/ Retirada</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="text-2xl font-extrabold mt-1 text-emerald-400">{kpis.ready}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Receita OS (Prontas/Entregues)</span>
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
              </div>
              <p className="text-2xl font-extrabold mt-1 text-indigo-400">
                {formatBRL(kpis.revenue)}
              </p>
            </div>
          </div>

          {/* BARRA DE AÇÕES E FILTROS */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Buscar por Nº da OS (#5001), nome do cliente, WhatsApp, notebook, placa de vídeo ou Nº de série..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoNotifyOnStatusChange}
                    onChange={e => setAutoNotifyOnStatusChange(e.target.checked)}
                    className="rounded accent-emerald-500"
                  />
                  Avisar cliente no WhatsApp ao mudar status
                </label>

                <button
                  type="button"
                  onClick={openNewOs}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition"
                >
                  <Plus className="w-4 h-4" />
                  Nova Ordem de Serviço
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'Todas as OS' },
                { id: 'bench', label: 'Entrada / Diagnóstico' },
                { id: 'waiting_approval', label: 'Aguardando Aprovação' },
                { id: 'approved_repair', label: 'Em Reparo' },
                { id: 'ready', label: 'Prontas p/ Retirada' },
                { id: 'delivered', label: 'Entregues' }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                    statusFilter === f.id
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* MODAL / FORMULÁRIO DE ABERTURA OU EDIÇÃO DE OS */}
          {showForm && (
            <form
              onSubmit={handleSubmitOs}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-indigo-500/40 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-indigo-400" />
                  {osForm.id
                    ? 'Editar Ordem de Serviço / Laudo Técnico'
                    : 'Entrada de Equipamento — Nova Ordem de Serviço (OS)'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Nome do Cliente *
                  </label>
                  <input
                    required
                    value={osForm.customerName}
                    onChange={e => setOsForm(p => ({ ...p, customerName: e.target.value }))}
                    placeholder="Ex: Carlos Mendes"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    WhatsApp c/ DDD (p/ avisos automáticos)
                  </label>
                  <input
                    value={osForm.customerPhone}
                    onChange={e => setOsForm(p => ({ ...p, customerPhone: e.target.value }))}
                    placeholder="Ex: 5511999998888"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Tipo de Equipamento
                  </label>
                  <select
                    value={osForm.deviceType}
                    onChange={e => setOsForm(p => ({ ...p, deviceType: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    {DEVICE_TYPES.map(dt => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Marca / Modelo / Configuração *
                  </label>
                  <input
                    required
                    value={osForm.brandModel}
                    onChange={e => setOsForm(p => ({ ...p, brandModel: e.target.value }))}
                    placeholder="Ex: Notebook Acer Nitro 5 AN515 / RTX 3050"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Nº de Série / Service Tag
                  </label>
                  <input
                    value={osForm.serialNumber}
                    onChange={e => setOsForm(p => ({ ...p, serialNumber: e.target.value }))}
                    placeholder="Opcional"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Senha do Windows / PIN (uso interno)
                  </label>
                  <input
                    value={osForm.devicePassword}
                    onChange={e => setOsForm(p => ({ ...p, devicePassword: e.target.value }))}
                    placeholder="Ex: 1234 / Sem senha"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Acessórios Deixados na Loja
                  </label>
                  <input
                    value={osForm.accessories}
                    onChange={e => setOsForm(p => ({ ...p, accessories: e.target.value }))}
                    placeholder="Ex: Carregador original 135W, case preta"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Status da Bancada
                  </label>
                  <select
                    value={osForm.status}
                    onChange={e => setOsForm(p => ({ ...p, status: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                  >
                    {Object.entries(OS_STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Defeito Relatado pelo Cliente / Serviço Solicitado
                  </label>
                  <textarea
                    rows={3}
                    value={osForm.reportedIssue}
                    onChange={e => setOsForm(p => ({ ...p, reportedIssue: e.target.value }))}
                    placeholder="Ex: Esquenta muito em jogos, desliga após 15 min e cliente pediu orçamento de upgrade SSD 1TB."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Laudo Técnico / Diagnóstico & Peças Necessárias
                  </label>
                  <textarea
                    rows={3}
                    value={osForm.technicalReport}
                    onChange={e => setOsForm(p => ({ ...p, technicalReport: e.target.value }))}
                    placeholder="Ex: Cooler obstruído e pasta ressecada. Limpeza química + pasta térmica Thermal Grizzly + SSD NVMe 1TB Kingston."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Valor de Peças (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={osForm.partsTotal}
                    onChange={e => setOsForm(p => ({ ...p, partsTotal: e.target.value }))}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Mão de Obra (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={osForm.laborTotal}
                    onChange={e => setOsForm(p => ({ ...p, laborTotal: e.target.value }))}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Garantia (dias)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={osForm.warrantyDays}
                    onChange={e => setOsForm(p => ({ ...p, warrantyDays: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  />
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-right">
                  <span className="block text-[10px] text-emerald-300 font-bold">Total da OS</span>
                  <span className="text-base font-extrabold text-emerald-400">
                    {formatBRL(Number(osForm.partsTotal || 0) + Number(osForm.laborTotal || 0))}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={osForm.notifyWhatsApp}
                    onChange={e => setOsForm(p => ({ ...p, notifyWhatsApp: e.target.checked }))}
                    className="rounded accent-emerald-500"
                  />
                  Disparar atualização pelo WhatsApp conectado ao salvar
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingOs}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg"
                  >
                    {savingOs ? 'Salvando...' : osForm.id ? 'Salvar Alterações da OS' : 'Emitir OS na Bancada'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* LISTA DE ORDENS DE SERVIÇO */}
          {filteredOrders.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
              <Monitor className="w-10 h-10 text-slate-500 mx-auto" />
              <p className="text-sm font-bold">Nenhuma Ordem de Serviço encontrada neste filtro.</p>
              <p className="text-xs text-slate-400">
                Clique em &ldquo;Nova Ordem de Serviço&rdquo; para dar entrada em notebooks, PCs, placas de vídeo ou consoles.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map(os => {
                const stMeta = OS_STATUS_META[os.status] || OS_STATUS_META.received;
                return (
                  <div
                    key={os.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-slate-700 transition"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white text-xs font-extrabold">
                          OS #{os.osNumber || os.number}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${stMeta.cls}`}
                        >
                          {stMeta.label}
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {os.deviceType} • {os.brandModel}
                        </span>
                        {os.serialNumber && (
                          <span className="text-[11px] text-slate-400">S/N: {os.serialNumber}</span>
                        )}
                      </div>

                      <div className="text-xs text-slate-500 dark:text-slate-300">
                        <strong>Cliente:</strong> {os.customerName}{' '}
                        {os.customerPhone ? `• WhatsApp: ${os.customerPhone}` : ''}{' '}
                        {os.accessories ? `• Acessórios: ${os.accessories}` : ''}
                      </div>

                      {os.reportedIssue && (
                        <p className="text-xs text-slate-400">
                          <strong className="text-slate-300">Relato:</strong> {os.reportedIssue}
                        </p>
                      )}
                      {os.technicalReport && (
                        <p className="text-xs text-emerald-400/90">
                          <strong>Laudo Técnico:</strong> {os.technicalReport}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2.5 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-200 dark:border-slate-800">
                      <div className="text-left lg:text-right">
                        <span className="text-[11px] text-slate-400 block">
                          Peças {formatBRL(os.partsTotal || 0)} + M.O. {formatBRL(os.laborTotal || 0)} • Garantia {os.warrantyDays || 90}d
                        </span>
                        <span className="text-lg font-extrabold text-emerald-400">
                          {formatBRL(os.total || 0)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          value={os.status}
                          onChange={e =>
                            onUpdateServiceOrder(os.id, {
                              status: e.target.value,
                              notifyWhatsApp: autoNotifyOnStatusChange
                            })
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-[11px] font-bold"
                        >
                          {Object.entries(OS_STATUS_META).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v.label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => openEditOs(os)}
                          title="Editar Laudo / Valores"
                          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white text-slate-400 transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePrintOs(os)}
                          title="Imprimir OS 2 Vias (Bancada + Garantia Cliente)"
                          className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white text-slate-300 text-[11px] font-bold flex items-center gap-1 transition"
                        >
                          <Printer className="w-3.5 h-3.5" /> 2 Vias
                        </button>

                        {os.customerPhone && (
                          <a
                            href={buildWhatsAppOsLink(os)}
                            target="_blank"
                            rel="noreferrer"
                            title="Abrir conversa no WhatsApp com resumo da OS"
                            className="px-2.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[11px] font-bold flex items-center gap-1 transition"
                          >
                            <Send className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => onDeleteServiceOrder(os.id)}
                          title="Excluir OS"
                          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-600 hover:text-white text-slate-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA 2: MONTADOR DE PC GAMER & ORÇAMENTO RÁPIDO */}
      {tab === 'pc_builder' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* COLUNA ESQUERDA: SLOTS DE HARDWARE */}
          <div className="xl:col-span-2 space-y-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Nome do Cliente (p/ Cotação e Pedido)
                </label>
                <input
                  value={pcClientName}
                  onChange={e => setPcClientName(e.target.value)}
                  placeholder="Ex: Lucas Gamer / Empresa XYZ"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  WhatsApp do Cliente (opcional)
                </label>
                <input
                  value={pcClientPhone}
                  onChange={e => setPcClientPhone(e.target.value)}
                  placeholder="Ex: 5511999998888"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                />
              </div>
            </div>

            {PC_SLOTS.map(slot => {
              const st = slots[slot.key] || { catalogId: '', name: '', unitPrice: '', qty: 1 };
              return (
                <div
                  key={slot.key}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {slot.label}
                      </span>
                    </div>

                    {catalog.length > 0 && (
                      <select
                        value={st.catalogId}
                        onChange={e => handleSelectCatalogForSlot(slot.key, e.target.value)}
                        className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] max-w-xs"
                      >
                        <option value="">Escolher do Catálogo ou digitar abaixo...</option>
                        {catalog.map(item => (
                          <option key={item.id} value={item.id}>
                            {item.name} — {formatBRL(item.price)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      value={st.name}
                      onChange={e =>
                        setSlots(p => ({
                          ...p,
                          [slot.key]: { ...p[slot.key], name: e.target.value }
                        }))
                      }
                      placeholder={slot.hint}
                      className="sm:col-span-7 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                    />
                    <input
                      type="number"
                      min="1"
                      value={st.qty}
                      onChange={e =>
                        setSlots(p => ({
                          ...p,
                          [slot.key]: { ...p[slot.key], qty: e.target.value }
                        }))
                      }
                      title="Quantidade (ex: 2 pentes de RAM)"
                      className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-center font-bold"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={st.unitPrice}
                      onChange={e =>
                        setSlots(p => ({
                          ...p,
                          [slot.key]: { ...p[slot.key], unitPrice: e.target.value }
                        }))
                      }
                      placeholder="Preço R$"
                      className="sm:col-span-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* COLUNA DIREITA: RESUMO FINANCEIRO PIX vs 12X E CONVERSÃO */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-emerald-500/30 space-y-4 sticky top-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-sm flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-400" /> Resumo da Máquina
                </h3>
                <p className="text-[11px] text-slate-400">
                  {pcSummary.selectedItems.length} componente(s) selecionado(s)
                </p>
              </div>
              {pcSummary.selectedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCreatedPcOrder(null);
                    setSlots(
                      PC_SLOTS.reduce((acc, s) => {
                        acc[s.key] = { catalogId: '', name: '', unitPrice: '', qty: 1 };
                        return acc;
                      }, {})
                    );
                  }}
                  className="text-[11px] text-rose-400 hover:underline font-bold"
                >
                  Limpar Setup
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                  Desconto PIX à Vista (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={pixDiscountPct}
                  onChange={e => setPixDiscountPct(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">
                  Parcelas no Cartão
                </label>
                <input
                  type="number"
                  min="1"
                  max="21"
                  value={installmentsCount}
                  onChange={e => setInstallmentsCount(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold"
                />
              </div>
            </div>

            {pcSummary.selectedItems.length > 0 && (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 border-y border-slate-200 dark:border-slate-800 py-3">
                {pcSummary.selectedItems.map(it => (
                  <div key={it.slotKey} className="flex items-center justify-between text-xs gap-2">
                    <span className="truncate text-slate-300">
                      {it.qty}x {it.name}
                    </span>
                    <span className="font-bold shrink-0">{formatBRL(it.lineTotal)}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Total Bruto / Cartão:</span>
                <span className="font-bold text-slate-200">{formatBRL(pcSummary.grossTotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Parcelado no Cartão:</span>
                <span className="font-bold text-indigo-400">
                  {pcSummary.inst}x de {formatBRL(pcSummary.installmentValue)}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                <div className="flex justify-between text-[11px] text-emerald-300 font-bold">
                  <span>À Vista no PIX ({pcSummary.pct}% OFF)</span>
                  <span>-{formatBRL(pcSummary.discountAmount)}</span>
                </div>
                <div className="text-2xl font-extrabold text-emerald-400 mt-0.5">
                  {formatBRL(pcSummary.pixTotal)}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={pcSummary.selectedItems.length === 0}
                onClick={handleCopyPcQuote}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-2 transition"
              >
                {copiedQuote ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedQuote ? 'Cotação Copiada p/ Colar no WhatsApp!' : 'Copiar Cotação Formatada p/ WhatsApp'}
              </button>

              <button
                type="button"
                disabled={pcSummary.selectedItems.length === 0}
                onClick={handleGeneratePcOrder}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-2 transition"
              >
                <QrCode className="w-4 h-4" />
                Gerar Pedido no Caixa + PIX Copia e Cola
              </button>

              <button
                type="button"
                disabled={pcSummary.selectedItems.length === 0}
                onClick={handlePrintPcQuote}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 transition"
              >
                <Printer className="w-4 h-4" />
                Imprimir Orçamento Formal A4
              </button>
            </div>

            {createdPcOrder && (
              <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-1.5 text-xs">
                <div className="font-bold text-indigo-300">
                  Pedido #{createdPcOrder.number} gerado em Pedidos & PDV!
                </div>
                {(createdPcOrder.pixCopyPaste || createdPcOrder.pixPayload) && (
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard.writeText(
                        createdPcOrder.pixCopyPaste || createdPcOrder.pixPayload
                      )
                    }
                    className="w-full py-1.5 rounded-lg bg-indigo-600 text-white text-[11px] font-bold"
                  >
                    Copiar PIX Copia e Cola ({formatBRL(createdPcOrder.total)})
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

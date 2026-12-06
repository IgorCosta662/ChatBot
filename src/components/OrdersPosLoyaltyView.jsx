import React, { useMemo, useState } from 'react';
import {
  ClipboardList,
  ShoppingCart,
  TicketPercent,
  Award,
  ExternalLink,
  Copy,
  Check,
  Printer,
  MessageCircle,
  Plus,
  Minus,
  Trash2,
  QrCode,
  Search,
  Truck,
  Store,
  Sparkles,
  Save
} from 'lucide-react';

const STATUS_META = {
  pending_pix: {
    label: 'Aguardando PIX',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40'
  },
  paid: {
    label: 'Pago / Confirmado',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
  },
  preparing: {
    label: 'Em Preparo / Separação',
    badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40'
  },
  shipped: {
    label: 'Saiu p/ Entrega / Pronto',
    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
  },
  completed: {
    label: 'Concluído / Entregue',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40'
  },
  cancelled: {
    label: 'Cancelado',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40'
  }
};

export default function OrdersPosLoyaltyView({
  db,
  onCreateOrder,
  onUpdateOrder,
  onDeleteOrder,
  onSaveCoupon,
  onDeleteCoupon,
  onSaveLoyaltyConfig
}) {
  const [tab, setTab] = useState('orders'); // 'orders' | 'pos' | 'coupons' | 'loyalty'
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [autoNotifyWa, setAutoNotifyWa] = useState(true);
  const [copiedStoreUrl, setCopiedStoreUrl] = useState(false);

  // Estado PDV Rápido (Frente de Caixa)
  const [posCart, setPosCart] = useState([]);
  const [posCustomer, setPosCustomer] = useState('');
  const [posPhone, setPosPhone] = useState('');
  const [posFulfillment, setPosFulfillment] = useState('pickup');
  const [posAddress, setPosAddress] = useState('');
  const [posCoupon, setPosCoupon] = useState('');
  const [posManualDiscount, setPosManualDiscount] = useState(0);
  const [posResult, setPosResult] = useState(null);

  // Estado Novo Cupom
  const [newCpn, setNewCpn] = useState({
    code: '',
    type: 'percent',
    value: 10,
    minOrder: 0,
    maxUses: 200,
    description: ''
  });

  // Estado Fidelidade / Cashback
  const [loyaltyForm, setLoyaltyForm] = useState({
    enabled: db.loyaltyConfig?.enabled !== false,
    cashbackPercent: db.loyaltyConfig?.cashbackPercent ?? 5,
    vipMinSpent: db.loyaltyConfig?.vipMinSpent ?? 500,
    rewardMessage:
      db.loyaltyConfig?.rewardMessage ||
      'Parabéns! Você acumulou Cashback VIP para seu próximo pedido!'
  });

  const cid = db.companyId || db.activeCompanyId || 'comp-main';
  const storePublicUrl = `${window.location.origin}/loja/${cid}`;

  const orders = db.orders || [];
  const coupons = db.coupons || [];
  const activeCatalog = (db.catalog || []).filter(p => p.active !== false);

  const metrics = useMemo(() => {
    const validOrders = orders.filter(o => o.status !== 'cancelled');
    const paidOrders = orders.filter(o =>
      ['paid', 'preparing', 'shipped', 'completed'].includes(o.status)
    );
    const pendingOrders = orders.filter(o => o.status === 'pending_pix');
    const revenue = paidOrders.reduce((acc, o) => acc + Number(o.total || 0), 0);
    const pendingVal = pendingOrders.reduce((acc, o) => acc + Number(o.total || 0), 0);
    const avgTicket = validOrders.length > 0 ? revenue / Math.max(1, paidOrders.length) : 0;
    return {
      revenue,
      pendingCount: pendingOrders.length,
      pendingVal,
      avgTicket,
      totalCount: orders.length
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        String(o.number || '').includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.customerPhone || '').toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  // Ranking Clientes VIP & Cashback
  const vipRanking = useMemo(() => {
    const map = new Map();
    const pct = Number(loyaltyForm.cashbackPercent || 0) / 100;
    for (const o of orders) {
      if (o.status === 'cancelled' || o.status === 'pending_pix') continue;
      const key = (o.customerPhone || o.customerName || 'Cliente').trim();
      const prev = map.get(key) || {
        name: o.customerName || 'Cliente',
        phone: o.customerPhone || '',
        ordersCount: 0,
        totalSpent: 0
      };
      prev.ordersCount += 1;
      prev.totalSpent += Number(o.total || 0);
      map.set(key, prev);
    }
    return Array.from(map.values())
      .map(c => ({
        ...c,
        cashback: Number((c.totalSpent * pct).toFixed(2)),
        isVip: c.totalSpent >= Number(loyaltyForm.vipMinSpent || 500)
      }))
      .sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders, loyaltyForm.cashbackPercent, loyaltyForm.vipMinSpent]);

  const printThermalReceipt = order => {
    const company = db.settings?.companyName || 'LOJA OFICIAL';
    const itemsHtml = (order.items || [])
      .map(
        i =>
          `<div style="display:flex;justify-content:space-between;margin:4px 0"><span>${i.qty}x ${
            i.name
          }</span><span>R$ ${(Number(i.price || 0) * Number(i.qty || 1)).toFixed(2)}</span></div>`
      )
      .join('');

    const win = window.open('', '_blank', 'width=380,height=620');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Comanda #${order.number}</title>
      <style>
        body { font-family: monospace; width: 290px; margin: 0 auto; padding: 12px; color: #000; font-size: 12px; }
        .center { text-align: center; }
        .hr { border-top: 1px dashed #000; margin: 8px 0; }
        .bold { font-weight: bold; }
      </style></head><body>
      <div class="center bold" style="font-size:15px">${company}</div>
      <div class="center">COMANDA / PEDIDO #${order.number}</div>
      <div class="center">${new Date(order.createdAt).toLocaleString('pt-BR')}</div>
      <div class="hr"></div>
      <div><b>Cliente:</b> ${order.customerName}</div>
      ${order.customerPhone ? `<div><b>Fone:</b> ${order.customerPhone}</div>` : ''}
      <div><b>Tipo:</b> ${order.fulfillment === 'pickup' ? 'RETIRADA NO BALCÃO' : 'ENTREGA'}</div>
      ${order.address ? `<div><b>End:</b> ${order.address}</div>` : ''}
      ${order.notes ? `<div><b>Obs:</b> ${order.notes}</div>` : ''}
      <div class="hr"></div>
      ${itemsHtml}
      <div class="hr"></div>
      ${order.discount > 0 ? `<div style="display:flex;justify-content:space-between"><span>Desconto:</span><span>- R$ ${Number(order.discount).toFixed(2)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;font-size:14px" class="bold"><span>TOTAL:</span><span>R$ ${Number(order.total || 0).toFixed(2)}</span></div>
      <div class="hr"></div>
      <div class="center">Obrigado pela preferência!</div>
      <script>window.onload = () => { window.print(); };</script>
      </body></html>`);
    win.document.close();
  };

  const openWhatsAppRecovery = order => {
    const digits = String(order.customerPhone || '').replace(/\D/g, '');
    const company = db.settings?.companyName || 'Nossa Loja';
    const text =
      order.status === 'pending_pix'
        ? `Olá, *${order.customerName}*! Aqui é da *${company}*. Vi que seu *Pedido #${order.number}* (R$ ${Number(
            order.total || 0
          ).toFixed(2)}) ficou aguardando confirmação do PIX. Quer que eu segure os itens no estoque para você finalizar agora?`
        : `Olá, *${order.customerName}*! Falando sobre seu *Pedido #${order.number}* aqui na *${company}*!`;

    if (!digits) {
      navigator.clipboard.writeText(text);
      alert('Pedido sem telefone cadastrado — copiei a mensagem pronta para sua área de transferência!');
      return;
    }
    const full = digits.startsWith('55') ? digits : `55${digits}`;
    window.open(`https://wa.me/${full}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Funções do PDV Rápido
  const addPosItem = prod => {
    const unit = Number(prod.promoPrice > 0 && prod.promoPrice < prod.price ? prod.promoPrice : prod.price || 0);
    setPosCart(prev => {
      const ex = prev.find(i => i.id === prod.id);
      if (ex) return prev.map(i => (i.id === prod.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { id: prod.id, name: prod.name, price: unit, qty: 1 }];
    });
  };

  const changePosQty = (id, delta) => {
    setPosCart(prev =>
      prev
        .map(i => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter(i => i.qty > 0)
    );
  };

  const posSubtotal = posCart.reduce((acc, i) => acc + i.price * i.qty, 0);
  const matchedPosCoupon = coupons.find(
    c => c.active !== false && c.code === posCoupon.trim().toUpperCase()
  );
  const couponDisc = matchedPosCoupon
    ? matchedPosCoupon.type === 'percent'
      ? posSubtotal * (Number(matchedPosCoupon.value || 0) / 100)
      : Number(matchedPosCoupon.value || 0)
    : 0;
  const totalPosDiscount = Math.min(posSubtotal, couponDisc + Number(posManualDiscount || 0));
  const posFinalTotal = Math.max(0, Number((posSubtotal - totalPosDiscount).toFixed(2)));

  const handleFinishPosSale = async e => {
    e.preventDefault();
    if (!posCart.length) return;
    const res = await onCreateOrder({
      customerName: posCustomer.trim() || 'Cliente Balcão',
      customerPhone: posPhone.trim(),
      channel: 'pdv',
      fulfillment: posFulfillment,
      address: posAddress.trim(),
      items: posCart,
      subtotal: posSubtotal,
      discount: totalPosDiscount,
      couponCode: matchedPosCoupon?.code || '',
      total: posFinalTotal,
      status: 'pending_pix'
    });
    if (res?.order) {
      setPosResult(res);
      setPosCart([]);
      setPosCustomer('');
      setPosPhone('');
      setPosManualDiscount(0);
      setPosCoupon('');
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-6xl mx-auto space-y-6">
      {/* CABEÇALHO + LINK DA VITRINE DIGITAL PÚBLICA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2.5">
            <ClipboardList className="w-6 h-6 text-emerald-400" />{' '}
            {db.storeConfig?.menuLabels?.orders || 'Central de Pedidos, PDV, Cupons & Fidelidade'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Gerencie pedidos vindos do WhatsApp, Instagram e Vitrine Online, imprima comandas 80mm, crie cupons e acompanhe clientes VIP!
          </p>
        </div>

        {/* Botão Vitrine Digital Online (/loja) */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-900 p-2 rounded-2xl border border-emerald-500/30">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(storePublicUrl);
              setCopiedStoreUrl(true);
              setTimeout(() => setCopiedStoreUrl(false), 2000);
            }}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition"
            title="Copie este link para colocar na Bio do Instagram e enviar no WhatsApp!"
          >
            {copiedStoreUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedStoreUrl ? 'Link da Loja Copiado!' : 'Copiar Link da Vitrine Online'}
          </button>
          <a
            href={`/loja/${cid}`}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 transition"
          >
            Abrir Vitrine Online <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* KPIS COMERCIAIS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-400 font-semibold">Vendas Confirmadas</div>
          <div className="text-2xl font-extrabold text-emerald-400 mt-1">
            R$ {metrics.revenue.toFixed(2)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-400 font-semibold">Aguardando PIX (Recuperar)</div>
          <div className="text-2xl font-extrabold text-amber-400 mt-1">
            {metrics.pendingCount} <span className="text-xs font-normal text-slate-400">(R$ {metrics.pendingVal.toFixed(2)})</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-400 font-semibold">Ticket Médio</div>
          <div className="text-2xl font-extrabold text-indigo-400 mt-1">
            R$ {metrics.avgTicket.toFixed(2)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-400 font-semibold">Cupons Ativos na IA</div>
          <div className="text-2xl font-extrabold text-pink-400 mt-1">
            {coupons.filter(c => c.active !== false).length}
          </div>
        </div>
      </div>

      {/* SUB-ABAS */}
      <div className="flex flex-wrap gap-1.5 bg-slate-200 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-300 dark:border-slate-800 text-xs font-bold">
        {[
          { id: 'orders', label: `Fila de Pedidos & Comandas (${orders.length})`, icon: ClipboardList },
          { id: 'pos', label: 'Frente de Caixa / PDV Rápido', icon: ShoppingCart },
          { id: 'coupons', label: `Cupons de Desconto (${coupons.length})`, icon: TicketPercent },
          { id: 'loyalty', label: `Clientes VIP & Cashback (${vipRanking.length})`, icon: Award }
        ].map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition ${
                tab === t.id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          ABA 1: FILA DE PEDIDOS, AVISO WHATSAPP AUTOMÁTICO E COMANDA 80MM
         ===================================================================== */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap gap-1.5 text-xs font-bold">
              {[
                { id: 'all', label: 'Todos' },
                { id: 'pending_pix', label: 'Aguardando PIX' },
                { id: 'paid', label: 'Pagos' },
                { id: 'preparing', label: 'Em Preparo' },
                { id: 'shipped', label: 'Saiu p/ Entrega' },
                { id: 'completed', label: 'Concluídos' }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl border transition ${
                    statusFilter === f.id
                      ? 'bg-emerald-600 border-emerald-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-emerald-300 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoNotifyWa}
                  onChange={e => setAutoNotifyWa(e.target.checked)}
                  className="w-4 h-4 accent-emerald-500"
                />
                Avisar cliente no WhatsApp ao mudar status
              </label>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Buscar #pedido ou cliente..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-900/50 border border-slate-800 text-center text-sm text-slate-400">
              Nenhum pedido neste filtro. Os pedidos fechados pelo Bot no WhatsApp, na Vitrine Online ou no PDV aparecem automaticamente aqui!
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map(ord => {
                const st = STATUS_META[ord.status] || STATUS_META.pending_pix;
                return (
                  <div
                    key={ord.id}
                    className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs font-extrabold text-indigo-300">
                          #{ord.number}
                        </span>
                        <span className="font-extrabold text-base">{ord.customerName}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.badge}`}>
                          {st.label}
                        </span>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          {ord.fulfillment === 'pickup' ? (
                            <>
                              <Store className="w-3.5 h-3.5 text-indigo-400" /> Retirada Balcão
                            </>
                          ) : (
                            <>
                              <Truck className="w-3.5 h-3.5 text-emerald-400" /> Entrega
                            </>
                          )}
                        </span>
                        <span className="text-sm font-extrabold text-emerald-400">
                          R$ {Number(ord.total || 0).toFixed(2)}
                        </span>
                        {ord.couponCode && (
                          <span className="px-2 py-0.5 rounded bg-pink-500/15 text-pink-300 text-[10px] font-mono">
                            Cupom: {ord.couponCode}
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-300">
                        <strong>Itens:</strong>{' '}
                        {(ord.items || []).map(i => `${i.qty}x ${i.name}`).join(' • ')}
                      </div>

                      <div className="flex flex-wrap gap-4 text-[11px] text-slate-400">
                        <span>Data: {new Date(ord.createdAt).toLocaleString('pt-BR')}</span>
                        {ord.customerPhone && <span>WhatsApp: {ord.customerPhone}</span>}
                        {ord.address && <span>Endereço: {ord.address}</span>}
                        {ord.notes && <span className="text-amber-300">Obs: {ord.notes}</span>}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={ord.status}
                        onChange={e =>
                          onUpdateOrder(ord.id, {
                            status: e.target.value,
                            notifyWhatsApp: autoNotifyWa
                          })
                        }
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs font-bold"
                      >
                        <option value="pending_pix">Aguardando PIX</option>
                        <option value="paid">Pago / Confirmado</option>
                        <option value="preparing">Em Preparo / Separação</option>
                        <option value="shipped">Saiu p/ Entrega / Pronto</option>
                        <option value="completed">Concluído / Entregue</option>
                        <option value="cancelled">Cancelado</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => printThermalReceipt(ord)}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                        title="Imprimir comanda / recibo térmico 80mm"
                      >
                        <Printer className="w-3.5 h-3.5 text-indigo-400" /> Comanda
                      </button>

                      <button
                        type="button"
                        onClick={() => openWhatsAppRecovery(ord)}
                        className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {ord.status === 'pending_pix' ? 'Recuperar PIX' : 'Chamar Cliente'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteOrder(ord.id)}
                        className="p-2 rounded-xl hover:bg-rose-500/20 text-rose-400"
                        title="Excluir pedido"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          ABA 2: FRENTE DE CAIXA / PDV RÁPIDO DE BALCÃO E WHATSAPP
         ===================================================================== */}
      {tab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Grade de Produtos p/ Adicionar c/ 1 Clique */}
          <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-emerald-400" /> Clique nos Itens para Lançar na Venda
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
              {activeCatalog.map(prod => {
                const unit = Number(
                  prod.promoPrice > 0 && prod.promoPrice < prod.price ? prod.promoPrice : prod.price || 0
                );
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => addPosItem(prod)}
                    className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 hover:border-emerald-500 text-left flex flex-col justify-between gap-2 transition"
                  >
                    <div>
                      <div className="text-[10px] font-bold uppercase text-indigo-400">
                        {prod.category || 'Geral'}
                      </div>
                      <div className="font-bold text-xs mt-0.5 line-clamp-2">{prod.name}</div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-extrabold text-sm text-emerald-400">
                        R$ {unit.toFixed(2)}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                        + Adicionar
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Resumo do Caixa + QR Code PIX Gerado */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <QrCode className="w-4 h-4 text-indigo-400" /> Carrinho PDV & Fechamento PIX
            </h3>

            {posResult?.pix && (
              <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/40 text-center space-y-2.5">
                <div className="text-xs font-extrabold text-emerald-400">
                  Pedido #{posResult.order.number} Gerado! Escaneie ou Copie:
                </div>
                <div className="inline-block p-2 bg-white rounded-xl">
                  <img src={posResult.pix.qrDataUrl} alt="QR PIX" className="w-36 h-36" />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(posResult.pix.pixCopyPaste)}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    Copiar PIX
                  </button>
                  <button
                    type="button"
                    onClick={() => printThermalReceipt(posResult.order)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" /> Imprimir
                  </button>
                  <button
                    type="button"
                    onClick={() => setPosResult(null)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-slate-400 text-xs"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleFinishPosSale} className="space-y-3">
              <div className="space-y-2 max-h-44 overflow-y-auto border-b border-slate-800 pb-3">
                {posCart.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    Clique nos produtos ao lado para adicionar ao caixa.
                  </p>
                ) : (
                  posCart.map(item => (
                    <div key={item.id} className="flex items-center justify-between text-xs gap-2">
                      <span className="truncate flex-1 font-semibold">{item.name}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => changePosQty(item.id, -1)}
                          className="p-1 rounded bg-slate-800"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-bold w-5 text-center">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => changePosQty(item.id, 1)}
                          className="p-1 rounded bg-slate-800"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono text-emerald-400 w-20 text-right">
                        R$ {(item.price * item.qty).toFixed(2)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={posCustomer}
                  onChange={e => setPosCustomer(e.target.value)}
                  placeholder="Nome do Cliente"
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
                <input
                  value={posPhone}
                  onChange={e => setPosPhone(e.target.value)}
                  placeholder="WhatsApp (Opcional)"
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
                <input
                  value={posCoupon}
                  onChange={e => setPosCoupon(e.target.value.toUpperCase())}
                  placeholder="Cupom (Ex: VIP10)"
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono uppercase"
                />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={posManualDiscount || ''}
                  onChange={e => setPosManualDiscount(Number(e.target.value || 0))}
                  placeholder="Desconto Extra R$"
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={posFulfillment}
                  onChange={e => setPosFulfillment(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="pickup">Retirada no Balcão</option>
                  <option value="delivery">Entrega / Motoboy</option>
                </select>
                {posFulfillment === 'delivery' && (
                  <input
                    value={posAddress}
                    onChange={e => setPosAddress(e.target.value)}
                    placeholder="Endereço de entrega"
                    className="px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                  />
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal:</span>
                  <span>R$ {posSubtotal.toFixed(2)}</span>
                </div>
                {totalPosDiscount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Descontos:</span>
                    <span>- R$ {totalPosDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold pt-1 border-t border-slate-800">
                  <span>Total a Pagar:</span>
                  <span className="text-emerald-400">R$ {posFinalTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={!posCart.length}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
              >
                <QrCode className="w-4 h-4" /> Gerar Pedido + QR Code PIX Oficial
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          ABA 3: MOTOR DE CUPONS DE DESCONTO (FUNCIONA NO CHAT IA E NA VITRINE!)
         ===================================================================== */}
      {tab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async e => {
              e.preventDefault();
              if (!newCpn.code.trim()) return;
              await onSaveCoupon(newCpn);
              setNewCpn({
                code: '',
                type: 'percent',
                value: 10,
                minOrder: 0,
                maxUses: 200,
                description: ''
              });
            }}
            className="lg:col-span-5 p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-3.5"
          >
            <h3 className="font-bold text-base flex items-center gap-2">
              <Plus className="w-4 h-4 text-pink-400" /> Criar Novo Cupom Promocional
            </h3>
            <p className="text-xs text-slate-400">
              Quando o cliente escrever este código no WhatsApp/Instagram ou na Vitrine Online, o robô valida o pedido mínimo e já gera o PIX com o desconto exato!
            </p>

            <div>
              <label className="text-xs text-slate-400">Código do Cupom *</label>
              <input
                required
                value={newCpn.code}
                onChange={e => setNewCpn({ ...newCpn, code: e.target.value.toUpperCase() })}
                placeholder="Ex: MONSTER15, PRIMEIRACOMPRA"
                className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono font-bold uppercase"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Tipo de Desconto</label>
                <select
                  value={newCpn.type}
                  onChange={e => setNewCpn({ ...newCpn, type: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="percent">Porcentagem (%)</option>
                  <option value="fixed">Valor Fixo (R$)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Valor do Desconto</label>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  value={newCpn.value}
                  onChange={e => setNewCpn({ ...newCpn, value: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Pedido Mínimo (R$)</label>
                <input
                  type="number"
                  min="0"
                  value={newCpn.minOrder}
                  onChange={e => setNewCpn({ ...newCpn, minOrder: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Limite de Usos</label>
                <input
                  type="number"
                  min="0"
                  value={newCpn.maxUses}
                  onChange={e => setNewCpn({ ...newCpn, maxUses: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400">Descrição Interna / Campanha</label>
              <input
                value={newCpn.description}
                onChange={e => setNewCpn({ ...newCpn, description: e.target.value })}
                placeholder="Ex: Campanha Stories Fim de Semana"
                className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold"
            >
              Salvar e Ativar Cupom
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {coupons.map(cpn => (
              <div
                key={cpn.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="px-3 py-1 rounded-lg bg-pink-500/15 border border-pink-500/40 font-mono text-sm font-extrabold text-pink-300">
                      {cpn.code}
                    </span>
                    <span className="text-sm font-extrabold text-emerald-400">
                      {cpn.type === 'percent'
                        ? `${cpn.value}% OFF`
                        : `R$ ${Number(cpn.value).toFixed(2)} OFF`}
                    </span>
                    {Number(cpn.minOrder) > 0 && (
                      <span className="text-xs text-slate-400">
                        (Mín. R$ {Number(cpn.minOrder).toFixed(2)})
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400">
                    {cpn.description || 'Ativo no Chat IA, Vitrine Online e PDV'} • Usado{' '}
                    <strong>{cpn.usesCount || 0}</strong> de {cpn.maxUses || '∞'} vezes
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSaveCoupon({ ...cpn, active: cpn.active === false })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      cpn.active !== false
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {cpn.active !== false ? 'Ativo' : 'Pausado'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCoupon(cpn.id)}
                    className="p-2 rounded-xl hover:bg-rose-500/20 text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          ABA 4: PROGRAMA DE FIDELIDADE / CASHBACK & RANKING CLIENTES VIP
         ===================================================================== */}
      {tab === 'loyalty' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> Regras de Cashback & Clube VIP
            </h3>
            <p className="text-xs text-slate-400">
              Ao marcar um pedido como <strong>Concluído</strong>, o sistema calcula automaticamente o Cashback do cliente e envia a notificação no WhatsApp incentivando a recompra!
            </p>

            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold">
              <input
                type="checkbox"
                checked={loyaltyForm.enabled}
                onChange={e => setLoyaltyForm({ ...loyaltyForm, enabled: e.target.checked })}
                className="w-4 h-4 accent-emerald-500"
              />
              Ativar Programa de Cashback Automático
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">% de Cashback por Compra</label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={loyaltyForm.cashbackPercent}
                  onChange={e =>
                    setLoyaltyForm({ ...loyaltyForm, cashbackPercent: Number(e.target.value) })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs font-bold text-emerald-400"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Meta p/ Selo Cliente VIP (R$)</label>
                <input
                  type="number"
                  min="50"
                  value={loyaltyForm.vipMinSpent}
                  onChange={e =>
                    setLoyaltyForm({ ...loyaltyForm, vipMinSpent: Number(e.target.value) })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs font-bold text-amber-400"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSaveLoyaltyConfig(loyaltyForm)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Salvar Programa de Fidelidade
            </button>
          </div>

          <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" /> Ranking de Melhores Clientes & Saldo Cashback
            </h3>

            {vipRanking.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                Assim que os primeiros pedidos forem pagos/concluídos, o ranking de clientes aparecerá aqui!
              </p>
            ) : (
              vipRanking.map((cli, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm">{cli.name}</span>
                      {cli.isVip && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-extrabold">
                          CLIENTE VIP
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {cli.ordersCount} {cli.ordersCount === 1 ? 'compra' : 'compras'} • Total gasto:{' '}
                      <strong className="text-white">R$ {cli.totalSpent.toFixed(2)}</strong> • Cashback acumulado:{' '}
                      <strong className="text-emerald-400">R$ {cli.cashback.toFixed(2)}</strong>
                    </div>
                  </div>

                  {cli.phone && (
                    <button
                      type="button"
                      onClick={() => {
                        const d = String(cli.phone).replace(/\D/g, '');
                        const full = d.startsWith('55') ? d : `55${d}`;
                        const msg = `Olá, *${cli.name}*! Passando para avisar que você tem *R$ ${cli.cashback.toFixed(
                          2
                        )} de Cashback VIP* disponível aqui na *${
                          db.settings?.companyName || 'nossa loja'
                        }* para usar no seu próximo pedido!`;
                        window.open(`https://wa.me/${full}?text=${encodeURIComponent(msg)}`, '_blank');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Enviar Cashback
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

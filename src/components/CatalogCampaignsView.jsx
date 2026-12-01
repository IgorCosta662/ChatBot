import React, { useEffect, useState } from 'react';
import {
  ShoppingBag,
  QrCode,
  Megaphone,
  Plus,
  Trash2,
  Copy,
  Check,
  Play,
  Clock,
  CheckCircle2,
  Edit3,
  Info,
  Image as ImageIcon,
  ExternalLink,
  Upload,
  Flame,
  Building2,
  FolderPlus,
  Tag,
  Wrench,
  Package,
  Search,
  X
} from 'lucide-react';

export default function CatalogCampaignsView({
  db,
  onSaveCategories,
  onSaveProduct,
  onDeleteProduct,
  onSavePixConfig,
  onSaveCampaign,
  onRunCampaign,
  onDeleteCampaign
}) {
  const [tab, setTab] = useState('catalog'); // 'catalog' | 'pix' | 'campaigns'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProd, setEditingProd] = useState(null);
  const [pixCfg, setPixCfg] = useState(db.pixConfig || {});
  const [pixAmount, setPixAmount] = useState('197.00');
  const [pixDesc, setPixDesc] = useState('Pedido');
  const [generatedPix, setGeneratedPix] = useState(null);
  const [copiedPix, setCopiedPix] = useState(false);

  const [editingCamp, setEditingCamp] = useState(null);

  useEffect(() => {
    setPixCfg(db.pixConfig || {});
    setSelectedCategory('all');
  }, [db.pixConfig, db.activeCompanyId]);

  const allItems = db.catalog || [];
  const allCategories = Array.from(
    new Set([
      ...(db.categories || []),
      ...allItems.map(i => i.category || 'Geral')
    ].filter(Boolean))
  );

  const handleAddCategory = async e => {
    e.preventDefault();
    const clean = newCategoryName.trim();
    if (!clean) return;
    const next = Array.from(new Set([...allCategories, clean]));
    setNewCategoryName('');
    setSelectedCategory(clean);
    await onSaveCategories?.(next);
  };

  const handleRemoveCategory = async cat => {
    const hasItems = allItems.some(i => (i.category || 'Geral') === cat);
    if (hasItems) {
      alert(`A categoria "${cat}" ainda possui itens cadastrados. Mova ou exclua os itens antes de remover a categoria.`);
      return;
    }
    const next = allCategories.filter(c => c !== cat);
    if (selectedCategory === cat) setSelectedCategory('all');
    await onSaveCategories?.(next);
  };

  const filteredCatalog = allItems.filter(item => {
    if (selectedCategory !== 'all' && (item.category || 'Geral') !== selectedCategory) {
      return false;
    }
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (item.name || '').toLowerCase().includes(q) ||
      (item.category || '').toLowerCase().includes(q) ||
      (item.description || '').toLowerCase().includes(q)
    );
  });

  const handleImageFileUpload = e => {
    const file = e.target.files?.[0];
    if (!file || !editingProd) return;
    const reader = new FileReader();
    reader.onload = () => {
      setEditingProd(prev => ({ ...prev, imageUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const generatePixNow = async ({ amount, description } = {}) => {
    const res = await fetch('/api/pix/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pixKey: pixCfg.pixKey,
        merchantName: pixCfg.merchantName,
        merchantCity: pixCfg.merchantCity,
        amount: amount ?? pixAmount,
        description: description ?? pixDesc
      })
    });
    const data = await res.json();
    setGeneratedPix(data);
    setTab('pix');
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-bold mb-1">
            <Building2 className="w-3 h-3" /> Empresa: {db.settings?.companyName || 'Sua Empresa'}
          </div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-emerald-400" /> Catálogo de Conversão, PIX & Campanhas
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Cadastre produtos ou serviços com foto, preço promocional no PIX e link de checkout para a IA vender no automático!
          </p>
        </div>

        <div className="flex bg-slate-200 dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'catalog' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" /> Catálogo ({db.catalog?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setTab('pix')}
            className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'pix' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" /> Gerador PIX QR
          </button>
          <button
            type="button"
            onClick={() => setTab('campaigns')}
            className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'campaigns' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" /> Campanhas ({db.campaigns?.length || 0})
          </button>
        </div>
      </div>

      {/* 1. ABA CATÁLOGO DE PRODUTOS & SERVIÇOS RICO */}
      {tab === 'catalog' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 text-xs text-emerald-200">
            <span className="flex items-center gap-2">
              <Info className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Catálogo por Categorias Inteligente:</strong> Separe seus produtos ou serviços em categorias (ex: <em>Whey, Creatina, PC Gamer, Serviços Técnicos</em>). Se o cliente pedir só uma categoria no WhatsApp, a IA filtra e envia todas as opções dela!
              </span>
            </span>
            <button
              type="button"
              onClick={() =>
                setEditingProd({
                  name: '',
                  category:
                    selectedCategory !== 'all'
                      ? selectedCategory
                      : allCategories[0] || 'Produtos',
                  itemType: 'product',
                  price: 149.9,
                  promoPrice: 129.9,
                  stock: 'Disponível',
                  imageUrl: '',
                  checkoutUrl: '',
                  active: true,
                  description: ''
                })
              }
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shrink-0 flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20"
            >
              <Plus className="w-4 h-4" /> Novo Produto / Serviço
            </button>
          </div>

          {/* BARRA DE CATEGORIAS PERSONALIZADAS + CRIADOR RÁPIDO + BUSCA */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <form onSubmit={handleAddCategory} className="flex items-center gap-2 flex-1">
                <FolderPlus className="w-4 h-4 text-indigo-400 shrink-0" />
                <input
                  value={newCategoryName}
                  onChange={e => setNewCategoryName(e.target.value)}
                  placeholder="Nova categoria (Ex: Whey Protein, Creatina, Placas de Vídeo, Formatação...)"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shrink-0 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Criar Categoria
                </button>
              </form>

              <div className="relative md:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2" />
                <input
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Buscar produto ou serviço..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  selectedCategory === 'all'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                Todas as Categorias ({allItems.length})
              </button>

              {allCategories.map(cat => {
                const count = allItems.filter(i => (i.category || 'Geral') === cat).length;
                const active = selectedCategory === cat;
                return (
                  <div
                    key={cat}
                    className={`inline-flex items-center rounded-xl text-xs font-semibold transition border ${
                      active
                        ? 'bg-indigo-600 border-indigo-500 text-white shadow'
                        : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className="px-3 py-1.5 flex items-center gap-1.5"
                    >
                      <Tag className="w-3 h-3 opacity-80" />
                      <span>{cat}</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-black/25 text-[10px]">
                        {count}
                      </span>
                    </button>
                    {count === 0 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCategory(cat)}
                        className="pr-2 pl-0.5 text-slate-400 hover:text-rose-400"
                        title="Remover categoria vazia"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {editingProd && (
            <div className="p-6 rounded-2xl bg-slate-100 dark:bg-slate-900 border-2 border-emerald-500/40 space-y-4 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <h3 className="font-bold text-sm text-emerald-400">
                  {editingProd.id ? 'Editar Item do Catálogo' : 'Cadastrar Novo Produto ou Serviço'}
                </h3>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Seletor Produto vs Serviço Prestado */}
                  <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setEditingProd({ ...editingProd, itemType: 'product' })}
                      className={`px-3 py-1 rounded-lg flex items-center gap-1.5 transition ${
                        editingProd.itemType !== 'service'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Package className="w-3.5 h-3.5" /> Produto
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProd({ ...editingProd, itemType: 'service' })}
                      className={`px-3 py-1 rounded-lg flex items-center gap-1.5 transition ${
                        editingProd.itemType === 'service'
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5" /> Serviço Prestado
                    </button>
                  </div>

                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProd.active !== false}
                      onChange={e => setEditingProd({ ...editingProd, active: e.target.checked })}
                      className="w-4 h-4 accent-emerald-500"
                    />
                    <span>Visível na IA</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="lg:col-span-2">
                  <label className="text-xs text-slate-400">
                    {editingProd.itemType === 'service'
                      ? 'Nome do Serviço Prestado *'
                      : 'Nome do Produto / Combo *'}
                  </label>
                  <input
                    value={editingProd.name}
                    onChange={e => setEditingProd({ ...editingProd, name: e.target.value })}
                    placeholder={
                      editingProd.itemType === 'service'
                        ? 'Ex: Formatação Completa + Backup / Consulta Especializada'
                        : 'Ex: Whey Isolado 900g / Placa de Vídeo RTX 4060'
                    }
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs text-indigo-400 font-semibold">
                    Categoria (escolha ou digite nova)
                  </label>
                  <input
                    list="company-categories-list"
                    value={editingProd.category}
                    onChange={e => setEditingProd({ ...editingProd, category: e.target.value })}
                    placeholder="Ex: Whey Protein, Peças, Serviços..."
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-indigo-500/50 text-sm font-semibold"
                  />
                  <datalist id="company-categories-list">
                    {allCategories.map(c => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="text-xs text-slate-400">Estoque / Disponibilidade</label>
                  <select
                    value={editingProd.stock || 'Disponível'}
                    onChange={e => setEditingProd({ ...editingProd, stock: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  >
                    <option value="Disponível">Disponível</option>
                    <option value="Últimas unidades!">🔥 Últimas unidades!</option>
                    <option value="Últimas vagas da semana!">🔥 Últimas vagas da semana!</option>
                    <option value="Promoção somente hoje!">⚡ Promoção somente hoje!</option>
                    <option value="Sob encomenda">Sob encomenda</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Preço Normal (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingProd.price}
                    onChange={e => setEditingProd({ ...editingProd, price: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs text-emerald-400 font-semibold">
                    Preço Promocional / PIX (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingProd.promoPrice ?? ''}
                    onChange={e => setEditingProd({ ...editingProd, promoPrice: e.target.value })}
                    placeholder="Opcional (ex: 129.90)"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-emerald-500/50 text-sm font-mono font-bold text-emerald-400"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="text-xs text-slate-400">
                    Link de Pagamento / Cartão (Checkout Externo — opcional)
                  </label>
                  <input
                    value={editingProd.checkoutUrl || ''}
                    onChange={e => setEditingProd({ ...editingProd, checkoutUrl: e.target.value })}
                    placeholder="https://mpago.la/... ou https://pay.kiwify.com.br/..."
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
                <div className="lg:col-span-2">
                  <label className="text-xs text-slate-400 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-indigo-400" /> Foto do Produto (URL ou Upload do PC — enviada no WhatsApp!)
                  </label>
                  <div className="flex gap-2 mt-1">
                    <input
                      value={editingProd.imageUrl || ''}
                      onChange={e => setEditingProd({ ...editingProd, imageUrl: e.target.value })}
                      placeholder="Cole a URL da imagem (https://...) ou envie do seu PC ->"
                      className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
                    />
                    <label className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" /> Foto PC
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {editingProd.imageUrl && (
                  <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-950 border border-slate-800">
                    <img
                      src={editingProd.imageUrl}
                      alt="Preview"
                      className="w-14 h-14 rounded-lg object-cover border border-slate-700"
                    />
                    <div className="text-[11px] text-slate-400">
                      <div className="font-bold text-emerald-400">Imagem pronta!</div>
                      <button
                        type="button"
                        onClick={() => setEditingProd({ ...editingProd, imageUrl: '' })}
                        className="text-rose-400 hover:underline mt-0.5"
                      >
                        Remover foto
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs text-slate-400">
                  Descrição Persuasiva, Benefícios & Argumentos de Venda (usados pela IA Closer)
                </label>
                <textarea
                  rows={3}
                  value={editingProd.description}
                  onChange={e => setEditingProd({ ...editingProd, description: e.target.value })}
                  placeholder="Descreva o que está incluso, garantias, diferenciais e por que vale a pena comprar..."
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProd(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveProduct(editingProd);
                    setEditingProd(null);
                  }}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  Salvar no Catálogo da Empresa
                </button>
              </div>
            </div>
          )}

          {filteredCatalog.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-700 text-center space-y-2">
              <Tag className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm font-bold text-slate-300">
                Nenhum item encontrado {selectedCategory !== 'all' ? `na categoria "${selectedCategory}"` : ''}
              </p>
              <p className="text-xs text-slate-400">
                Clique em <strong>"+ Novo Produto / Serviço"</strong> acima para adicionar itens nesta categoria!
              </p>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredCatalog.map(item => {
              const hasPromo =
                Number(item.promoPrice || 0) > 0 && Number(item.promoPrice) < Number(item.price);
              const effectivePrice = hasPromo ? Number(item.promoPrice) : Number(item.price || 0);

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl bg-slate-50 dark:bg-slate-900/85 border overflow-hidden flex flex-col justify-between transition ${
                    item.active === false
                      ? 'opacity-50 border-slate-800'
                      : 'border-slate-200 dark:border-slate-800 hover:border-emerald-500/40'
                  }`}
                >
                  <div>
                    {item.imageUrl && (
                      <div className="relative h-40 w-full bg-slate-950 overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                        {hasPromo && (
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-extrabold shadow">
                            OFERTA PIX
                          </span>
                        )}
                      </div>
                    )}

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
                            {item.category || 'Geral'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                              item.itemType === 'service'
                                ? 'bg-sky-500/15 text-sky-300'
                                : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {item.itemType === 'service' ? (
                              <>
                                <Wrench className="w-2.5 h-2.5" /> Serviço
                              </>
                            ) : (
                              <>
                                <Package className="w-2.5 h-2.5" /> Produto
                              </>
                            )}
                          </span>
                          {item.stock && item.stock !== 'Disponível' && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-bold flex items-center gap-1">
                              <Flame className="w-3 h-3" /> {item.stock}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingProd(item)}
                            className="p-1.5 rounded hover:bg-slate-800 text-slate-400"
                            title="Editar produto"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(item.id)}
                            className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                            title="Remover produto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h3 className="font-bold text-base leading-snug">{item.name}</h3>

                      <div>
                        {hasPromo && (
                          <div className="text-xs text-slate-500 line-through">
                            De R$ {Number(item.price).toFixed(2)}
                          </div>
                        )}
                        <div className="text-2xl font-extrabold text-emerald-400">
                          R$ {effectivePrice.toFixed(2)}
                          {hasPromo && (
                            <span className="text-[11px] font-semibold text-emerald-300 ml-1.5">
                              no PIX
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 line-clamp-3">{item.description}</p>

                      {item.checkoutUrl && (
                        <a
                          href={item.checkoutUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:underline font-semibold"
                        >
                          <ExternalLink className="w-3 h-3" /> Link de Checkout Cadastrado
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      onClick={() => {
                        setPixAmount(String(effectivePrice.toFixed(2)));
                        setPixDesc(item.name);
                        generatePixNow({ amount: effectivePrice, description: item.name });
                      }}
                      className="w-full py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <QrCode className="w-4 h-4" /> Gerar Cobrança PIX deste Item
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* 2. ABA GERADOR OFICIAL DE PIX (EMVCO BANCO CENTRAL) */}
      {tab === 'pix' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <QrCode className="w-4 h-4 text-emerald-400" /> Configurar Recebedor PIX — {db.settings?.companyName}
            </h3>
            <p className="text-xs text-slate-400">
              Cada empresa cadastrada pode ter sua própria chave PIX exclusiva! Padrão oficial BRCode (EMV + CRC16).
            </p>

            <div>
              <label className="text-xs text-slate-400">Chave PIX desta Empresa (CPF, CNPJ, E-mail, Celular ou Aleatória)</label>
              <input
                value={pixCfg.pixKey || ''}
                onChange={e => setPixCfg({ ...pixCfg, pixKey: e.target.value })}
                placeholder="Ex: financeiro@suaempresa.com.br ou +5511999999999"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Nome do Beneficiário</label>
                <input
                  value={pixCfg.merchantName || ''}
                  onChange={e => setPixCfg({ ...pixCfg, merchantName: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Cidade</label>
                <input
                  value={pixCfg.merchantCity || ''}
                  onChange={e => setPixCfg({ ...pixCfg, merchantCity: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
              <div>
                <label className="text-xs text-slate-400">Valor da Cobrança (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={pixAmount}
                  onChange={e => setPixAmount(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-emerald-500/50 text-sm font-mono font-bold text-emerald-400"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Identificação / Produto</label>
                <input
                  value={pixDesc}
                  onChange={e => setPixDesc(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onSavePixConfig(pixCfg)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                Salvar Chave da Empresa
              </button>
              <button
                type="button"
                onClick={() => generatePixNow()}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
              >
                <QrCode className="w-4 h-4" /> Gerar QR Code & Copia-e-Cola
              </button>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center space-y-4">
            {generatedPix ? (
              <>
                <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Cobrança PIX Pronta — R$ {Number(generatedPix.amount).toFixed(2)}
                </div>
                <div className="p-3 bg-white rounded-2xl shadow-xl border-4 border-emerald-500/50">
                  <img src={generatedPix.qrDataUrl} alt="QR PIX" className="w-52 h-52" />
                </div>
                <div className="w-full space-y-1.5 text-left">
                  <label className="text-[11px] text-slate-400">Código PIX Copia e Cola:</label>
                  <textarea
                    readOnly
                    rows={3}
                    value={generatedPix.pixCopyPaste}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-emerald-300 resize-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(generatedPix.pixCopyPaste);
                      setCopiedPix(true);
                      setTimeout(() => setCopiedPix(false), 1800);
                    }}
                    className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    {copiedPix ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedPix ? 'Copiado para enviar ao cliente!' : 'Copiar Código PIX Copia-e-Cola'}
                  </button>
                </div>
              </>
            ) : (
              <div className="text-slate-400 text-xs space-y-2 py-12">
                <QrCode className="w-12 h-12 mx-auto text-slate-600" />
                <p>Clique em <strong>"Gerar QR Code &amp; Copia-e-Cola"</strong> ao lado para exibir o pagamento aqui!</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. ABA CAMPANHAS EM MASSA & AGENDAMENTO */}
      {tab === 'campaigns' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Use variáveis dinâmicas como <code>{'{{nome}}'}</code> e <code>{'{{empresa}}'}</code> com intervalo seguro anti-bloqueio!
            </p>
            <button
              type="button"
              onClick={() =>
                setEditingCamp({
                  name: '',
                  channel: 'whatsapp',
                  messageTemplate:
                    'Olá {{nome}}! Tudo bem? Passando com uma oferta exclusiva hoje aqui na {{empresa}}! Quer receber nosso catálogo atualizado?',
                  delaySeconds: 4,
                  scheduledFor: '',
                  customNumbers: ''
                })
              }
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Criar Nova Campanha
            </button>
          </div>

          {editingCamp && (
            <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-indigo-500/40 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs text-slate-400">Nome da Campanha</label>
                  <input
                    value={editingCamp.name}
                    onChange={e => setEditingCamp({ ...editingCamp, name: e.target.value })}
                    placeholder="Ex: Promoção de Fim de Mês"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Canal</label>
                  <select
                    value={editingCamp.channel}
                    onChange={e => setEditingCamp({ ...editingCamp, channel: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  >
                    <option value="whatsapp">WhatsApp desta Empresa</option>
                    <option value="discord">Discord</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400">Intervalo Anti-Ban (seg)</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={editingCamp.delaySeconds}
                    onChange={e => setEditingCamp({ ...editingCamp, delaySeconds: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400">
                    Números Extras (opcional, separados por vírgula — vazio envia p/ todos Leads do CRM desta empresa)
                  </label>
                  <input
                    value={editingCamp.customNumbers}
                    onChange={e => setEditingCamp({ ...editingCamp, customNumbers: e.target.value })}
                    placeholder="5511999998888, 5521988887777"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">
                    Agendar Data/Hora (opcional — deixe em branco para disparar manualmente)
                  </label>
                  <input
                    type="datetime-local"
                    value={editingCamp.scheduledFor}
                    onChange={e => setEditingCamp({ ...editingCamp, scheduledFor: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400">Mensagem Personalizada</label>
                <textarea
                  rows={3}
                  value={editingCamp.messageTemplate}
                  onChange={e =>
                    setEditingCamp({ ...editingCamp, messageTemplate: e.target.value })
                  }
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCamp(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveCampaign(editingCamp);
                    setEditingCamp(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                >
                  Salvar Campanha
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {(db.campaigns || []).map(c => (
              <div
                key={c.id}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-indigo-400" />
                    <span className="font-bold text-base">{c.name}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-300 uppercase">
                      {c.status === 'completed'
                        ? 'Concluída'
                        : c.status === 'running'
                        ? 'Disparando...'
                        : c.status === 'scheduled'
                        ? 'Agendada'
                        : 'Pronta'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{c.messageTemplate}</p>
                  <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
                    <span>Canal: {c.channel.toUpperCase()}</span>
                    <span>Delay: {c.delaySeconds}s</span>
                    <span>Enviados: {c.sentCount || 0}</span>
                    {c.scheduledFor && (
                      <span className="text-amber-300 flex items-center gap-1">
                        <Clock className="w-3 h-3" />{' '}
                        {new Date(c.scheduledFor).toLocaleString('pt-BR')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={c.status === 'running'}
                    onClick={() => onRunCampaign(c.id)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    {c.status === 'completed' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" />
                    )}
                    {c.status === 'running' ? 'Enviando...' : 'Disparar Agora'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCampaign(c.id)}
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
    </div>
  );
}

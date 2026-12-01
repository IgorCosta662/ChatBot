import React, { useState } from 'react';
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
  Info
} from 'lucide-react';

export default function CatalogCampaignsView({
  db,
  onSaveProduct,
  onDeleteProduct,
  onSavePixConfig,
  onSaveCampaign,
  onRunCampaign,
  onDeleteCampaign
}) {
  const [tab, setTab] = useState('catalog'); // 'catalog' | 'pix' | 'campaigns'
  const [editingProd, setEditingProd] = useState(null);
  const [pixCfg, setPixCfg] = useState(db.pixConfig || {});
  const [pixAmount, setPixAmount] = useState('247.00');
  const [pixDesc, setPixDesc] = useState('Plano Pro Omnichannel');
  const [generatedPix, setGeneratedPix] = useState(null);
  const [copiedPix, setCopiedPix] = useState(false);

  const [editingCamp, setEditingCamp] = useState(null);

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
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-emerald-400" /> Vendas, Catálogo, PIX & Campanhas
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Gerencie seus produtos (usados automaticamente pela IA), gere cobranças PIX oficiais com QR Code e dispare campanhas agendadas!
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
            <Megaphone className="w-3.5 h-3.5" /> Campanhas & Disparos ({db.campaigns?.length || 0})
          </button>
        </div>
      </div>

      {/* 1. ABA CATÁLOGO DE PRODUTOS & SERVIÇOS */}
      {tab === 'catalog' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 text-xs text-emerald-200">
            <span className="flex items-center gap-2">
              <Info className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Sincronização Automática com os Bots:</strong> Todos os produtos ativos abaixo ficam disponíveis na hora para seus bots de WhatsApp, Instagram, Telegram e Site responderem preços e gerarem PIX!
              </span>
            </span>
            <button
              type="button"
              onClick={() =>
                setEditingProd({
                  name: '',
                  category: 'Produtos',
                  price: 97,
                  active: true,
                  description: ''
                })
              }
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shrink-0 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Novo Produto
            </button>
          </div>

          {editingProd && (
            <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-emerald-500/40 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Nome do Produto / Plano</label>
                  <input
                    value={editingProd.name}
                    onChange={e => setEditingProd({ ...editingProd, name: e.target.value })}
                    placeholder="Ex: Mentoria Individual"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Preço (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingProd.price}
                    onChange={e => setEditingProd({ ...editingProd, price: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Categoria</label>
                  <input
                    value={editingProd.category}
                    onChange={e => setEditingProd({ ...editingProd, category: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400">Descrição e Benefícios (Usado pela IA na venda)</label>
                <textarea
                  rows={3}
                  value={editingProd.description}
                  onChange={e => setEditingProd({ ...editingProd, description: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProd(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveProduct(editingProd);
                    setEditingProd(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Salvar no Catálogo
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(db.catalog || []).map(item => (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
                      {item.category}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingProd(item)}
                        className="p-1.5 rounded hover:bg-slate-800 text-slate-400"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(item.id)}
                        className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-bold text-base mt-2">{item.name}</h3>
                  <div className="text-2xl font-extrabold text-emerald-400 mt-1">
                    R$ {Number(item.price).toFixed(2)}
                  </div>
                  <p className="text-xs text-slate-400 mt-2">{item.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPixAmount(String(Number(item.price).toFixed(2)));
                    setPixDesc(item.name);
                    generatePixNow({ amount: item.price, description: item.name });
                  }}
                  className="w-full py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <QrCode className="w-4 h-4" /> Gerar Cobrança PIX deste Item
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. ABA GERADOR OFICIAL DE PIX (EMVCO BANCO CENTRAL) */}
      {tab === 'pix' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <QrCode className="w-4 h-4 text-emerald-400" /> Configurar Recebedor PIX & Gerar Cobrança
            </h3>
            <p className="text-xs text-slate-400">
              Padrão oficial BRCode (EMV + CRC16) compatível com todos os bancos brasileiros. Você também pode digitar <code>/pix 150</code> direto no Chat!
            </p>

            <div>
              <label className="text-xs text-slate-400">Sua Chave PIX (CPF, CNPJ, E-mail, Celular ou Aleatória)</label>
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
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
              >
                Salvar Chave Padrão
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
                  messageTemplate: 'Olá {{nome}}! Tudo bem? Passando com uma novidade especial da {{empresa}}!',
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
                    <option value="whatsapp">WhatsApp</option>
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
                    Números Extras (opcional, separados por vírgula — vazio envia p/ todos Leads do CRM)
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
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold"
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

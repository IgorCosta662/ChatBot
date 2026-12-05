import React, { useState } from 'react';
import {
  Globe,
  Share2,
  Copy,
  Check,
  Send,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Palette,
  Save,
  Monitor,
  Code2,
  X,
  MessageCircle
} from 'lucide-react';
import IconAvatar, { ICON_OPTIONS } from './IconAvatar.jsx';

export default function WidgetChannelsView({
  db,
  telegramStatus,
  onSaveWidgetConfig,
  onSaveChannels,
  onWidgetLiveMessage
}) {
  const [tab, setTab] = useState('widget'); // 'widget' | 'channels' | 'api'
  const [widgetForm, setWidgetForm] = useState(db.widget || {});
  const [channelsForm, setChannelsForm] = useState(db.channels || {});
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  // Simulador interativo do Widget direto no construtor
  const [previewOpen, setPreviewOpen] = useState(true);
  const [previewMsgs, setPreviewMsgs] = useState([
    { from: 'bot', text: db.widget?.welcomeMessage || 'Olá! Como posso ajudar?' }
  ]);
  const [previewInput, setPreviewInput] = useState('');

  const cid = db.companyId || db.activeCompanyId || 'comp-main';
  const embedSnippet = `<!-- Widget Oficial OmniBot Studio -->
<script 
  src="http://localhost:3001/widget.js" 
  data-server="http://localhost:3001"
  data-company="${cid}"
  defer
></script>`;

  const sendPreviewMsg = async textToSend => {
    const txt = textToSend ?? previewInput;
    if (!txt.trim()) return;
    setPreviewInput('');
    setPreviewMsgs(prev => [...prev, { from: 'user', text: txt }]);
    const res = await onWidgetLiveMessage({
      sessionId: 'wid-live-preview',
      channel: 'widget',
      customerName: 'Visitante Preview',
      text: txt
    });
    if (res?.replyText) {
      setPreviewMsgs(prev => [...prev, { from: 'bot', text: res.replyText }]);
    } else if (res?.status === 'human') {
      setPreviewMsgs(prev => [
        ...prev,
        { from: 'bot', text: 'Um operador humano assumiu esta conversa na Central Ao Vivo!' }
      ]);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Globe className="w-6 h-6 text-indigo-400" /> Widget p/ Sites & Canais Externos
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Personalize o balão flutuante para qualquer site e conecte Telegram, WhatsApp, Discord e API REST.
          </p>
        </div>

        <div className="flex bg-slate-200 dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('widget')}
            className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'widget' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            <Globe className="w-3.5 h-3.5" /> Construtor de Widget
          </button>
          <button
            type="button"
            onClick={() => setTab('channels')}
            className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'channels' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> Telegram / WhatsApp / Discord
          </button>
          <button
            type="button"
            onClick={() => setTab('api')}
            className={`px-3.5 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'api' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" /> API p/ Desenvolvedores
          </button>
        </div>
      </div>

      {/* ABA CONSTRUTOR DE WIDGET */}
      {tab === 'widget' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Palette className="w-4 h-4 text-indigo-400" /> Personalização Visual & Comportamento
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Título do Cabeçalho</label>
                <input
                  value={widgetForm.title || ''}
                  onChange={e => setWidgetForm({ ...widgetForm, title: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Subtítulo de Status</label>
                <input
                  value={widgetForm.subtitle || ''}
                  onChange={e => setWidgetForm({ ...widgetForm, subtitle: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-400">Cor Principal</label>
                <input
                  type="color"
                  value={widgetForm.primaryColor || '#6366f1'}
                  onChange={e => setWidgetForm({ ...widgetForm, primaryColor: e.target.value })}
                  className="w-full h-10 mt-1 rounded-lg cursor-pointer bg-transparent"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Ícone do Botão</label>
                <select
                  value={widgetForm.avatar || 'Bot'}
                  onChange={e => setWidgetForm({ ...widgetForm, avatar: e.target.value })}
                  className="w-full mt-1 px-2 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                >
                  {ICON_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Agente IA do Site</label>
                <select
                  value={widgetForm.personaId || 'sales-closer'}
                  onChange={e => setWidgetForm({ ...widgetForm, personaId: e.target.value })}
                  className="w-full mt-1 px-2 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs"
                >
                  {(db.personas || []).map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400">Mensagem de Boas-Vindas</label>
              <textarea
                rows={2}
                value={widgetForm.welcomeMessage || ''}
                onChange={e => setWidgetForm({ ...widgetForm, welcomeMessage: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
              />
            </div>

            <button
              type="button"
              onClick={async () => {
                setSaving(true);
                await onSaveWidgetConfig(widgetForm);
                setSaving(false);
              }}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando...' : 'Salvar Configurações do Widget'}
            </button>

            {/* Código de Incorporação */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5" /> Código para Colar em Qualquer Site HTML / WordPress / Shopify
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href="/widget-demo.html"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    Abrir Página Demo Real <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(embedSnippet);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="px-2.5 py-1 rounded bg-slate-800 text-xs flex items-center gap-1"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    Copiar
                  </button>
                </div>
              </div>
              <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-emerald-300 overflow-x-auto">
                {embedSnippet}
              </pre>
            </div>
          </div>

          {/* PREVIEW INTERATIVO AO VIVO DO WIDGET */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950/40 p-6 flex flex-col justify-end items-end min-h-[520px] relative overflow-hidden">
            <div className="absolute top-5 left-5 text-xs text-slate-400 flex items-center gap-1.5">
              <Monitor className="w-4 h-4 text-indigo-400" /> Simulação ao Vivo do Site do Seu Cliente (conectada ao seu CRM!)
            </div>

            {previewOpen && (
              <div className="w-full max-w-[350px] h-[410px] rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl flex flex-col overflow-hidden mb-3">
                <div
                  style={{ backgroundColor: widgetForm.primaryColor || '#6366f1' }}
                  className="px-4 py-3 text-white flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <IconAvatar icon={widgetForm.avatar} className="w-5 h-5" />
                    <div>
                      <div className="font-bold text-sm">{widgetForm.title}</div>
                      <div className="text-[11px] opacity-85">{widgetForm.subtitle}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    className="text-white/80 hover:text-white text-sm"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-950 text-xs">
                  {previewMsgs.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        style={
                          m.from === 'user'
                            ? { backgroundColor: widgetForm.primaryColor || '#6366f1' }
                            : {}
                        }
                        className={`max-w-[82%] px-3 py-2 rounded-2xl whitespace-pre-wrap ${
                          m.from === 'user'
                            ? 'text-white'
                            : 'bg-slate-800 text-slate-100 border border-slate-700'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  ))}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(widgetForm.quickReplies || []).map((qr, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => sendPreviewMsg(qr)}
                        className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-indigo-300"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={e => {
                    e.preventDefault();
                    sendPreviewMsg();
                  }}
                  className="p-2.5 bg-slate-900 border-t border-slate-800 flex gap-1.5"
                >
                  <input
                    value={previewInput}
                    onChange={e => setPreviewInput(e.target.value)}
                    placeholder="Teste o widget aqui..."
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    style={{ backgroundColor: widgetForm.primaryColor || '#6366f1' }}
                    className="p-2 rounded-xl text-white"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}

            <button
              type="button"
              onClick={() => setPreviewOpen(!previewOpen)}
              style={{ backgroundColor: widgetForm.primaryColor || '#6366f1' }}
              className="w-14 h-14 rounded-full shadow-xl flex items-center justify-center text-white hover:scale-105 transition"
            >
              <IconAvatar icon={widgetForm.avatar} className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {/* ABA TELEGRAM / WHATSAPP / DISCORD */}
      {tab === 'channels' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* TELEGRAM BOT REAL */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-sky-400" /> Telegram Bot
              </h3>
              <input
                type="checkbox"
                checked={Boolean(channelsForm.telegram?.enabled)}
                onChange={e =>
                  setChannelsForm({
                    ...channelsForm,
                    telegram: { ...channelsForm.telegram, enabled: e.target.checked }
                  })
                }
                className="w-4 h-4 accent-sky-500"
              />
            </div>
            <p className="text-xs text-slate-400">
              Crie um bot no <code>@BotFather</code> no Telegram, cole o Token abaixo e ative. O servidor inicia Long-Polling real imediatamente!
            </p>
            <div>
              <label className="text-xs text-slate-400">Bot Token (@BotFather)</label>
              <input
                type="password"
                value={channelsForm.telegram?.botToken || ''}
                onChange={e =>
                  setChannelsForm({
                    ...channelsForm,
                    telegram: { ...channelsForm.telegram, botToken: e.target.value }
                  })
                }
                placeholder="123456789:ABCdefGHIjklMNO..."
                className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
              />
            </div>

            {telegramStatus?.running ? (
              <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Conectado ao vivo como @{telegramStatus.botUsername}
              </div>
            ) : telegramStatus?.lastError ? (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {telegramStatus.lastError}
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => onSaveChannels(channelsForm)}
              className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
            >
              Salvar & Sincronizar Telegram
            </button>
          </div>

          {/* WHATSAPP CLOUD API */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-400" /> WhatsApp Cloud API
              </h3>
              <input
                type="checkbox"
                checked={Boolean(channelsForm.whatsapp?.enabled)}
                onChange={e =>
                  setChannelsForm({
                    ...channelsForm,
                    whatsapp: { ...channelsForm.whatsapp, enabled: e.target.checked }
                  })
                }
                className="w-4 h-4 accent-emerald-500"
              />
            </div>
            <p className="text-xs text-slate-400">
              Endpoint Webhook pronto para Meta WhatsApp Business API (isolado por empresa):
              <code className="block mt-1 p-1.5 rounded bg-slate-950 text-emerald-400">
                /api/webhooks/whatsapp/{cid}
              </code>
            </p>
            <div>
              <label className="text-xs text-slate-400">Verify Token</label>
              <input
                value={channelsForm.whatsapp?.verifyToken || ''}
                onChange={e =>
                  setChannelsForm({
                    ...channelsForm,
                    whatsapp: { ...channelsForm.whatsapp, verifyToken: e.target.value }
                  })
                }
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Phone Number ID</label>
              <input
                value={channelsForm.whatsapp?.phoneNumberId || ''}
                onChange={e =>
                  setChannelsForm({
                    ...channelsForm,
                    whatsapp: { ...channelsForm.whatsapp, phoneNumberId: e.target.value }
                  })
                }
                placeholder="Ex: 1092837465..."
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Permanent Access Token</label>
              <input
                type="password"
                value={channelsForm.whatsapp?.accessToken || ''}
                onChange={e =>
                  setChannelsForm({
                    ...channelsForm,
                    whatsapp: { ...channelsForm.whatsapp, accessToken: e.target.value }
                  })
                }
                placeholder="EAAG..."
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
              />
            </div>
            <button
              type="button"
              onClick={() => onSaveChannels(channelsForm)}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              Salvar WhatsApp
            </button>
          </div>

          {/* DISCORD */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Share2 className="w-4 h-4 text-purple-400" /> Discord Webhook
              </h3>
              <input
                type="checkbox"
                checked={Boolean(channelsForm.discord?.enabled)}
                onChange={e =>
                  setChannelsForm({
                    ...channelsForm,
                    discord: { ...channelsForm.discord, enabled: e.target.checked }
                  })
                }
                className="w-4 h-4 accent-purple-500"
              />
            </div>
            <p className="text-xs text-slate-400">
              Conecte um canal do seu servidor Discord para receber e responder interações da Central Omnichannel.
            </p>
            <div>
              <label className="text-xs text-slate-400">Discord Webhook URL</label>
              <input
                value={channelsForm.discord?.webhookUrl || ''}
                onChange={e =>
                  setChannelsForm({
                    ...channelsForm,
                    discord: { ...channelsForm.discord, webhookUrl: e.target.value }
                  })
                }
                placeholder="https://discord.com/api/webhooks/..."
                className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-xs font-mono"
              />
            </div>
            <button
              type="button"
              onClick={() => onSaveChannels(channelsForm)}
              className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold"
            >
              Salvar Discord
            </button>
          </div>
        </div>
      )}

      {/* ABA API PÚBLICA */}
      {tab === 'api' && (
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-4">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Share2 className="w-5 h-5 text-indigo-400" /> Endpoint HTTP REST Próprio do Seu ChatBot
          </h3>
          <p className="text-xs text-slate-400">
            Integre seu ChatBot com **n8n, Make, Zapier, Evolution API, sistemas ERP ou aplicativos mobile** chamando este endpoint:
          </p>
          <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-indigo-300 overflow-x-auto">
{`POST http://localhost:3001/api/v1/external/chat
Content-Type: application/json
X-API-Key: SUA_CHAVE_EXTERNA_OPCIONAL

{
  "companyId": "${cid}",
  "sessionId": "cliente-102",
  "channel": "whatsapp",
  "userName": "João Silva",
  "message": "Olá! Quais são os planos e preços?"
}`}
          </pre>
        </div>
      )}
    </div>
  );
}

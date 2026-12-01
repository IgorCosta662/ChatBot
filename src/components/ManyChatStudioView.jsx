import React, { useState } from 'react';
import {
  GitBranch,
  Plus,
  Trash2,
  Play,
  Tag,
  MessageSquare,
  Link2,
  Copy,
  Check,
  Power,
  ArrowDown,
  Zap,
  Key,
  Wrench,
  Save,
  X
} from 'lucide-react';

export default function ManyChatStudioView({
  db,
  onSaveManyChatFlow,
  onDeleteManyChatFlow,
  onSimulateIncoming
}) {
  const [tab, setTab] = useState('flows'); // 'flows' | 'growth'
  const [editing, setEditing] = useState(null);
  const [simResult, setSimResult] = useState(null);
  const [copiedLink, setCopiedLink] = useState('');

  // Growth Tools (Gerador de Links Mágicos p/ Bio e Anúncios)
  const [waNumber, setWaNumber] = useState('5511999998888');
  const [waKeyword, setWaKeyword] = useState('EU QUERO');
  const [igHandle, setIgHandle] = useState(
    (db.channels?.instagram?.username || 'suaempresa').replace(/^@/, '')
  );

  const startNewFlow = () => {
    setEditing({
      name: 'Novo Funil Automático ManyChat',
      active: true,
      channels: ['all'],
      matchType: 'contains',
      triggerKeywords: 'quero desconto, oferta',
      publicCommentReply: 'Te mandei a condição secreta no seu Direct agora!',
      steps: [
        { id: `s-${Date.now()}-1`, type: 'tag', tag: 'Interessado_Oferta' },
        {
          id: `s-${Date.now()}-2`,
          type: 'message',
          text: 'Oi, {{cliente}}! Aqui é {{atendente}} da **{{empresa}}**! Vi que você pediu nossa oferta especial!',
          buttons: ['Quero Pagar no PIX', 'Ver Catálogo Completo']
        }
      ]
    });
  };

  const addStepToEditing = type => {
    if (!editing) return;
    const step =
      type === 'tag'
        ? { id: `s-${Date.now()}`, type: 'tag', tag: 'Nova_Tag_Lead' }
        : {
            id: `s-${Date.now()}`,
            type: 'message',
            text: 'Digite o próximo passo da mensagem para {{cliente}}...',
            buttons: []
          };
    setEditing({ ...editing, steps: [...(editing.steps || []), step] });
  };

  const testFlowNow = async flow => {
    const sampleKw = (flow.triggerKeywords || [])[0] || 'EU QUERO';
    const res = await onSimulateIncoming({
      sessionId: `mc-sim-${Date.now()}`,
      channel: 'instagram',
      customerName: '@seguidor.teste',
      text: sampleKw
    });
    setSimResult({
      flowName: flow.name,
      keyword: sampleKw,
      publicCommentReply: res?.publicCommentReply || flow.publicCommentReply,
      dmReply: res?.replyText || 'Fluxo executado!',
      tags: res?.thread?.tags || []
    });
  };

  const waMagicLink = `https://wa.me/${waNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
    waKeyword
  )}`;
  const igMagicLink = `https://ig.me/m/${igHandle}`;

  return (
    <div className="h-full overflow-y-auto p-6 max-w-6xl mx-auto space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2.5">
            <GitBranch className="w-6 h-6 text-pink-400" /> Estúdio de Funis & Automações (Estilo ManyChat)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Construa fluxos visuais com gatilhos de comentários/palavras-chave, aplicação automática de Tags, botões interativos e Links Mágicos p/ Bio!
          </p>
        </div>

        <div className="flex bg-slate-200 dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('flows')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'flows' ? 'bg-pink-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" /> Construtor de Funis ({db.manychatFlows?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setTab('growth')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'growth' ? 'bg-pink-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" /> Growth Tools (Links p/ Bio & Ads)
          </button>
        </div>
      </div>

      {/* =====================================================================
          ABA 1: CONSTRUTOR DE FUNIS ESTILO MANYCHAT
         ===================================================================== */}
      {tab === 'flows' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={startNewFlow}
              className="px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-pink-600/20"
            >
              <Plus className="w-4 h-4" /> Criar Novo Funil ManyChat
            </button>
          </div>

          {/* Resultado do Teste Ao Vivo */}
          {simResult && (
            <div className="p-5 rounded-2xl bg-gradient-to-r from-pink-950/60 to-indigo-950/60 border border-pink-500/40 space-y-2.5 text-xs">
              <div className="font-bold text-pink-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4" /> Simulação ManyChat Executada: {simResult.flowName}
                </span>
                <button
                  type="button"
                  onClick={() => setSimResult(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-slate-300">
                <strong>1. Cliente comentou/enviou:</strong> <code>"{simResult.keyword}"</code>
              </div>
              {simResult.publicCommentReply && (
                <div className="text-amber-300">
                  <strong>2. Resposta Pública no Post/Reels:</strong> {simResult.publicCommentReply}
                </div>
              )}
              {simResult.tags?.length > 0 && (
                <div className="text-emerald-300 flex flex-wrap items-center gap-1">
                  <strong>3. Etiquetas (Tags) Aplicadas no Lead:</strong>
                  {simResult.tags.map((t, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 inline-flex items-center gap-1"
                    >
                      <Tag className="w-3 h-3" /> {t}
                    </span>
                  ))}
                </div>
              )}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 whitespace-pre-wrap text-slate-100">
                <strong>4. Direct / Mensagem Enviada no Automático:</strong>
                <div className="mt-1 text-emerald-300">{simResult.dmReply}</div>
              </div>
            </div>
          )}

          {/* EDITOR VISUAL DE BLOCOS DO FUNIL */}
          {editing && (
            <div className="p-6 rounded-2xl bg-slate-100 dark:bg-slate-900 border-2 border-pink-500/40 space-y-5">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Wrench className="w-4 h-4 text-pink-400" /> Editor Visual de Blocos do Funil
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Nome do Funil</label>
                  <input
                    value={editing.name}
                    onChange={e => setEditing({ ...editing, name: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">
                    Palavras-Gatilho (separadas por vírgula)
                  </label>
                  <input
                    value={
                      Array.isArray(editing.triggerKeywords)
                        ? editing.triggerKeywords.join(', ')
                        : editing.triggerKeywords
                    }
                    onChange={e => setEditing({ ...editing, triggerKeywords: e.target.value })}
                    placeholder="eu quero, link, vip"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">
                    Resposta Automática no Comentário do Post (Instagram)
                  </label>
                  <input
                    value={editing.publicCommentReply || ''}
                    onChange={e => setEditing({ ...editing, publicCommentReply: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
              </div>

              {/* Blocos Encadeados */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-pink-400 uppercase">
                  Sequência de Blocos do Fluxo:
                </div>

                {(editing.steps || []).map((st, idx) => (
                  <div key={st.id} className="space-y-2">
                    <div className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold flex items-center gap-1.5 text-indigo-300">
                          {st.type === 'tag' ? (
                            <>
                              <Tag className="w-3.5 h-3.5 text-emerald-400" /> Passo {idx + 1}: Aplicar Etiqueta (Tag ManyChat)
                            </>
                          ) : (
                            <>
                              <MessageSquare className="w-3.5 h-3.5 text-pink-400" /> Passo {idx + 1}: Enviar Mensagem + Botões
                            </>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              steps: editing.steps.filter((_, i) => i !== idx)
                            })
                          }
                          className="text-rose-400 hover:underline"
                        >
                          Remover Bloco
                        </button>
                      </div>

                      {st.type === 'tag' ? (
                        <input
                          value={st.tag || ''}
                          onChange={e => {
                            const copy = [...editing.steps];
                            copy[idx] = { ...st, tag: e.target.value };
                            setEditing({ ...editing, steps: copy });
                          }}
                          placeholder="Ex: Lead_Quente_Reels"
                          className="w-full px-3 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs font-mono text-emerald-300"
                        />
                      ) : (
                        <div className="space-y-2">
                          <textarea
                            rows={3}
                            value={st.text || ''}
                            onChange={e => {
                              const copy = [...editing.steps];
                              copy[idx] = { ...st, text: e.target.value };
                              setEditing({ ...editing, steps: copy });
                            }}
                            className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-xs"
                          />
                          <input
                            value={(st.buttons || []).join(', ')}
                            onChange={e => {
                              const copy = [...editing.steps];
                              copy[idx] = {
                                ...st,
                                buttons: e.target.value
                                  .split(',')
                                  .map(b => b.trim())
                                  .filter(Boolean)
                              };
                              setEditing({ ...editing, steps: copy });
                            }}
                            placeholder="Botões de escolha rápida (separados por vírgula)"
                            className="w-full px-3 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs"
                          />
                        </div>
                      )}
                    </div>
                    {idx < editing.steps.length - 1 && (
                      <ArrowDown className="w-4 h-4 text-slate-500 mx-auto" />
                    )}
                  </div>
                ))}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => addStepToEditing('tag')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1"
                  >
                    <Tag className="w-3.5 h-3.5" /> + Adicionar Bloco de Tag
                  </button>
                  <button
                    type="button"
                    onClick={() => addStepToEditing('message')}
                    className="px-3 py-1.5 rounded-lg bg-pink-600/20 border border-pink-500/40 text-pink-300 text-xs font-semibold flex items-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> + Adicionar Bloco de Mensagem
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveManyChatFlow(editing);
                    setEditing(null);
                  }}
                  className="px-5 py-2 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> Salvar e Ativar Funil
                </button>
              </div>
            </div>
          )}

          {/* LISTA VISUAL DOS FUNIS ATIVOS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(db.manychatFlows || []).map(flow => (
              <div
                key={flow.id}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base">{flow.name}</h3>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Zap className="w-3 h-3 text-amber-400" /> Disparado <strong>{flow.runsCount || 0}</strong> vezes • Ativo em todos os canais
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveManyChatFlow({ ...flow, active: flow.active === false })
                      }
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 ${
                        flow.active !== false
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      <Power className="w-3 h-3" /> {flow.active !== false ? 'ATIVO' : 'PAUSADO'}
                    </button>
                  </div>

                  {/* Gatilhos */}
                  <div className="flex flex-wrap gap-1.5">
                    {(flow.triggerKeywords || []).map((kw, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-0.5 rounded-full bg-pink-500/15 border border-pink-500/30 text-[11px] font-mono text-pink-300 inline-flex items-center gap-1"
                      >
                        <Key className="w-3 h-3" /> "{kw}"
                      </span>
                    ))}
                  </div>

                  {/* Mapa Visual dos Passos */}
                  <div className="space-y-1.5 pt-1">
                    {(flow.steps || []).map((s, idx) => (
                      <div
                        key={s.id || idx}
                        className="p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-800 text-xs"
                      >
                        {s.type === 'tag' ? (
                          <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                            <Tag className="w-3.5 h-3.5" /> Aplica Tag: <code>{s.tag}</code>
                          </span>
                        ) : (
                          <div className="text-slate-300 line-clamp-2 flex items-start gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-pink-400 mt-0.5 shrink-0" />
                            <span>{s.text}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => testFlowNow(flow)}
                    className="px-3.5 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Testar Funil Ao Vivo
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditing(flow)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs"
                    >
                      Editar Blocos
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteManyChatFlow(flow.id)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          ABA 2: GROWTH TOOLS (LINKS MÁGICOS P/ BIO E ANÚNCIOS)
         ===================================================================== */}
      {tab === 'growth' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Link2 className="w-5 h-5 text-emerald-400" /> Link Mágico de WhatsApp c/ Gatilho de Funil
            </h3>
            <p className="text-xs text-slate-400">
              Coloque este link na Bio do Instagram ou em Anúncios! Quando o cliente clicar, ele já abre o WhatsApp enviando a palavra-chave que dispara seu Funil ManyChat sozinho!
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Seu WhatsApp (DDI+DDD+Número)</label>
                <input
                  value={waNumber}
                  onChange={e => setWaNumber(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Palavra-Gatilho do Funil</label>
                <input
                  value={waKeyword}
                  onChange={e => setWaKeyword(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
                />
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-400 break-all">
              {waMagicLink}
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(waMagicLink);
                setCopiedLink('wa');
                setTimeout(() => setCopiedLink(''), 1800);
              }}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              {copiedLink === 'wa' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedLink === 'wa' ? 'Link Copiado!' : 'Copiar Link Mágico WhatsApp'}
            </button>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Link2 className="w-5 h-5 text-pink-400" /> Link Direto p/ Direct do Instagram (ig.me)
            </h3>
            <p className="text-xs text-slate-400">
              Leva o seguidor direto para a janela de Direct da sua empresa com 1 clique em Stories ou Campanhas!
            </p>
            <div>
              <label className="text-xs text-slate-400">Usuário do Instagram (sem @)</label>
              <input
                value={igHandle}
                onChange={e => setIgHandle(e.target.value.replace(/^@/, ''))}
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
              />
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-pink-400 break-all">
              {igMagicLink}
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(igMagicLink);
                setCopiedLink('ig');
                setTimeout(() => setCopiedLink(''), 1800);
              }}
              className="w-full py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              {copiedLink === 'ig' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedLink === 'ig' ? 'Link Copiado!' : 'Copiar Link Direto Instagram'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

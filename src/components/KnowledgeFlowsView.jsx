import React, { useState, useRef } from 'react';
import {
  BookOpen,
  Upload,
  Plus,
  Trash2,
  Search,
  Zap,
  FileText,
  Edit3,
  CheckCircle2
} from 'lucide-react';

export default function KnowledgeFlowsView({
  db,
  onSaveKnowledge,
  onDeleteKnowledge,
  onSaveFlow,
  onDeleteFlow
}) {
  const [tab, setTab] = useState('kb'); // 'kb' | 'flows'
  const [editingDoc, setEditingDoc] = useState(null);
  const [editingFlow, setEditingFlow] = useState(null);
  const [testQuery, setTestQuery] = useState('');
  const [testResults, setTestResults] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const handleUploadFileToRag = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      await onSaveKnowledge({
        title: file.name,
        category: 'Arquivo Importado',
        file: {
          name: file.name,
          mimeType: file.type,
          base64Data: reader.result
        }
      });
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const runRagTest = async e => {
    e.preventDefault();
    if (!testQuery.trim()) return;
    const res = await fetch('/api/knowledge/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: testQuery })
    });
    const data = await res.json();
    setTestResults(data);
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-400" /> Base de Conhecimento (RAG) & Fluxos
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Treine seu ChatBot com PDFs, manuais, tabelas de preços e configure automações comerciais inteligentes.
          </p>
        </div>

        <div className="flex bg-slate-200 dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('kb')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'kb' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> Documentos RAG ({db.knowledge?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setTab('flows')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'flows' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" /> Regras & Gatilhos ({db.flows?.length || 0})
          </button>
        </div>
      </div>

      {tab === 'kb' && (
        <div className="space-y-6">
          {/* Simulador de Busca RAG + Botões de Adição */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <form
              onSubmit={runRagTest}
              className="lg:col-span-2 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2.5"
            >
              <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5" /> Testador do Motor RAG BM25 ao Vivo
              </div>
              <div className="flex gap-2">
                <input
                  value={testQuery}
                  onChange={e => setTestQuery(e.target.value)}
                  placeholder="Ex: Qual o valor do plano Pro e política de reembolso?"
                  className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Search className="w-4 h-4" /> Testar Busca
                </button>
              </div>
              {testResults && (
                <div className="pt-2 space-y-1.5">
                  {testResults.length === 0 ? (
                    <p className="text-xs text-slate-400">Nenhum documento relevante encontrado para esta busca.</p>
                  ) : (
                    testResults.map(r => (
                      <div
                        key={r.id}
                        className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs flex items-center justify-between"
                      >
                        <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {r.title}
                        </span>
                        <span className="font-mono text-[11px] text-emerald-400">
                          Score BM25: {r.score}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </form>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex flex-col justify-center gap-2.5">
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,.md,.csv,.json"
                onChange={handleUploadFileToRag}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                {uploading ? 'Extraindo texto...' : 'Importar PDF / CSV / TXT'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setEditingDoc({ title: '', category: 'Comercial', content: '' })
                }
                className="w-full py-2.5 px-4 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Escrever Artigo / FAQ Manual
              </button>
            </div>
          </div>

          {editingDoc && (
            <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-emerald-500/40 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs text-slate-400">Título do Documento</label>
                  <input
                    value={editingDoc.title}
                    onChange={e => setEditingDoc({ ...editingDoc, title: e.target.value })}
                    placeholder="Ex: Tabela de Frete e Prazos de Entrega"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Categoria</label>
                  <input
                    value={editingDoc.category}
                    onChange={e => setEditingDoc({ ...editingDoc, category: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400">Conteúdo Completo (Indexado pela IA)</label>
                <textarea
                  rows={6}
                  value={editingDoc.content}
                  onChange={e => setEditingDoc({ ...editingDoc, content: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveKnowledge(editingDoc);
                    setEditingDoc(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Salvar na Base RAG
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(db.knowledge || []).map(doc => (
              <div
                key={doc.id}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm">{doc.title}</h3>
                        <span className="text-[11px] text-emerald-400">{doc.category}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingDoc(doc)}
                        className="p-1.5 rounded hover:bg-slate-800 text-slate-400"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteKnowledge(doc.id)}
                        className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-3 whitespace-pre-wrap line-clamp-4">
                    {doc.content}
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 flex justify-between">
                  <span>Fonte: {doc.source || 'manual'}</span>
                  <span>{(doc.content || '').length} caracteres</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'flows' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setEditingFlow({
                  name: '',
                  active: true,
                  keywords: '',
                  action: 'direct_reply',
                  response: ''
                })
              }
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Nova Regra de Automação
            </button>
          </div>

          {editingFlow && (
            <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-emerald-500/40 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Nome da Regra</label>
                  <input
                    value={editingFlow.name}
                    onChange={e => setEditingFlow({ ...editingFlow, name: e.target.value })}
                    placeholder="Ex: Desconto PIX"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Palavras-chave (separadas por vírgula)</label>
                  <input
                    value={
                      Array.isArray(editingFlow.keywords)
                        ? editingFlow.keywords.join(', ')
                        : editingFlow.keywords
                    }
                    onChange={e => setEditingFlow({ ...editingFlow, keywords: e.target.value })}
                    placeholder="pix, desconto, boleto"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Ação</label>
                  <select
                    value={editingFlow.action}
                    onChange={e => setEditingFlow({ ...editingFlow, action: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                  >
                    <option value="direct_reply">Resposta Automática Direta</option>
                    <option value="human_handoff">Transferir p/ Atendente Humano</option>
                    <option value="rag_boost">Instrução Extra p/ IA</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400">Mensagem / Instrução</label>
                <textarea
                  rows={3}
                  value={editingFlow.response || editingFlow.responseHint || ''}
                  onChange={e => setEditingFlow({ ...editingFlow, response: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingFlow(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveFlow(editingFlow);
                    setEditingFlow(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Salvar Regra
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {(db.flows || []).map(f => (
              <div
                key={f.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    <span className="font-bold text-sm">{f.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-emerald-400">
                      {f.action === 'human_handoff' ? 'Transbordo Humano' : 'Gatilho Ativo'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Gatilhos:{' '}
                    {(f.keywords || []).map((k, i) => (
                      <code key={i} className="mx-1 px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300">
                        {k}
                      </code>
                    ))}
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{f.response || f.responseHint}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSaveFlow({ ...f, active: !f.active })}
                    className={`p-2 rounded-lg ${
                      f.active ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500 bg-slate-800'
                    }`}
                    title="Ativar / Desativar"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFlow(f.id)}
                    className="p-2 rounded-lg hover:bg-rose-500/20 text-rose-400"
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

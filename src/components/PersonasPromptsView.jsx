import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  MessageSquarePlus,
  Sparkles,
  Terminal,
  Edit3,
  Bot,
  Zap,
  Brain,
  BookOpen
} from 'lucide-react';
import IconAvatar, { ICON_OPTIONS } from './IconAvatar.jsx';

export default function PersonasPromptsView({
  db,
  onSavePersona,
  onDeletePersona,
  onSavePrompt,
  onDeletePrompt,
  onAddMemory,
  onDeleteMemory,
  onStartChatWithPersona
}) {
  const [tab, setTab] = useState('personas'); // 'personas' | 'prompts' | 'memories'
  const [editingPersona, setEditingPersona] = useState(null);
  const [editingPrompt, setEditingPrompt] = useState(null);
  const [newMemoryFact, setNewMemoryFact] = useState('');

  const emptyPersona = {
    name: '',
    role: '',
    avatar: 'Brain',
    color: '#6366f1',
    temperature: 0.7,
    useRag: true,
    systemPrompt: ''
  };

  const emptyPrompt = {
    command: '/novo',
    title: '',
    category: 'Produtividade',
    content: ''
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-indigo-400" /> Agentes IA & Biblioteca de Prompts
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Crie especialistas sob medida com personalidade própria e atalhos rápidos acionáveis com <code>/</code> no chat.
          </p>
        </div>

        <div className="flex bg-slate-200 dark:bg-slate-900 p-1 rounded-xl border border-slate-300 dark:border-slate-800 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('personas')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'personas' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5" /> Personas / Agentes ({db.personas?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setTab('prompts')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'prompts' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" /> Prompts Rápidos ({db.prompts?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setTab('memories')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-1.5 ${
              tab === 'memories' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Brain className="w-3.5 h-3.5" /> Memória da IA ({db.memories?.length || 0})
          </button>
        </div>
      </div>

      {/* ABA PERSONAS */}
      {tab === 'personas' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setEditingPersona({ ...emptyPersona })}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" /> Criar Novo Agente
            </button>
          </div>

          {editingPersona && (
            <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-indigo-500/40 space-y-4">
              <h3 className="font-bold text-base">
                {editingPersona.id ? 'Editar Agente' : 'Novo Agente Especialista'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Ícone Vetorial</label>
                  <select
                    value={editingPersona.avatar}
                    onChange={e => setEditingPersona({ ...editingPersona, avatar: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                  >
                    {ICON_OPTIONS.map(opt => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label} ({opt.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-slate-400">Nome do Agente</label>
                  <input
                    value={editingPersona.name}
                    onChange={e => setEditingPersona({ ...editingPersona, name: e.target.value })}
                    placeholder="Ex: Especialista Jurídico / Nutricionista"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">
                    Criatividade (Temp: {editingPersona.temperature})
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1.2"
                    step="0.1"
                    value={editingPersona.temperature}
                    onChange={e =>
                      setEditingPersona({ ...editingPersona, temperature: Number(e.target.value) })
                    }
                    className="w-full mt-3 accent-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Especialidade / Cargo</label>
                  <input
                    value={editingPersona.role}
                    onChange={e => setEditingPersona({ ...editingPersona, role: e.target.value })}
                    placeholder="Ex: Consultoria Estratégica e Contratos"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPersona.useRag !== false}
                      onChange={e =>
                        setEditingPersona({ ...editingPersona, useRag: e.target.checked })
                      }
                      className="rounded accent-indigo-500 w-4 h-4"
                    />
                    <span>Permitir acesso à Base de Conhecimento (RAG)</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400">Instrução de Sistema (System Prompt)</label>
                <textarea
                  rows={4}
                  value={editingPersona.systemPrompt}
                  onChange={e =>
                    setEditingPersona({ ...editingPersona, systemPrompt: e.target.value })
                  }
                  placeholder="Descreva como este agente deve pensar, responder, formatar e agir..."
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPersona(null)}
                  className="px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSavePersona(editingPersona);
                    setEditingPersona(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  Salvar Agente
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(db.personas || []).map(p => (
              <div
                key={p.id}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex flex-col justify-between hover:border-indigo-500/50 transition"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                        <IconAvatar icon={p.avatar} className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-base">{p.name}</h3>
                        <p className="text-xs text-indigo-400">{p.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingPersona(p)}
                        className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400"
                        title="Editar"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {p.id !== 'omnibot' && (
                        <button
                          type="button"
                          onClick={() => onDeletePersona(p.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 line-clamp-3">
                    {p.systemPrompt}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    Temp: {p.temperature} •
                    {p.useRag !== false ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <BookOpen className="w-3 h-3" /> RAG On
                      </span>
                    ) : (
                      'RAG Off'
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartChatWithPersona(p.id)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600/15 hover:bg-indigo-600 text-indigo-400 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" /> Conversar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA PROMPTS */}
      {tab === 'prompts' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setEditingPrompt({ ...emptyPrompt })}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Novo Atalho de Prompt
            </button>
          </div>

          {editingPrompt && (
            <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-indigo-500/40 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Comando Rápido</label>
                  <input
                    value={editingPrompt.command}
                    onChange={e => setEditingPrompt({ ...editingPrompt, command: e.target.value })}
                    placeholder="/resumo"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Título</label>
                  <input
                    value={editingPrompt.title}
                    onChange={e => setEditingPrompt({ ...editingPrompt, title: e.target.value })}
                    placeholder="Resumo Executivo"
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Categoria</label>
                  <input
                    value={editingPrompt.category}
                    onChange={e => setEditingPrompt({ ...editingPrompt, category: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400">Conteúdo do Prompt</label>
                <textarea
                  rows={4}
                  value={editingPrompt.content}
                  onChange={e => setEditingPrompt({ ...editingPrompt, content: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPrompt(null)}
                  className="px-4 py-2 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSavePrompt(editingPrompt);
                    setEditingPrompt(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                >
                  Salvar Prompt
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(db.prompts || []).map(prm => (
              <div
                key={prm.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-md bg-indigo-500/15 text-indigo-400 font-mono text-xs font-bold flex items-center gap-1">
                        <Terminal className="w-3 h-3" /> {prm.command}
                      </span>
                      <h4 className="font-semibold text-sm">{prm.title}</h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingPrompt(prm)}
                        className="p-1.5 rounded hover:bg-slate-800 text-slate-400"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePrompt(prm.id)}
                        className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-2.5 whitespace-pre-wrap line-clamp-3">
                    {prm.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA MEMÓRIA DE LONGO PRAZO DA IA */}
      {tab === 'memories' && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <Brain className="w-4 h-4 text-indigo-400" /> Fatos Permanentes da Memória de Longo Prazo (compartilhados com todos os Bots)
            </h3>
            <p className="text-xs text-slate-400">
              Adicione regras de negócio, preferências pessoais ou políticas importantes. Você também pode ensinar fatos conversando com o bot usando <code>/lembrar ...</code>!
            </p>
            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!newMemoryFact.trim()) return;
                await onAddMemory?.(newMemoryFact.trim());
                setNewMemoryFact('');
              }}
              className="flex gap-2"
            >
              <input
                value={newMemoryFact}
                onChange={e => setNewMemoryFact(e.target.value)}
                placeholder="Ex: Entregamos para todo o Brasil com frete grátis acima de R$ 199..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-700 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Memorizar
              </button>
            </form>
          </div>

          <div className="space-y-2.5">
            {(db.memories || []).map(mem => (
              <div
                key={mem.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
              >
                <div className="text-sm text-slate-200 flex items-center gap-2.5">
                  <Brain className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>{mem.fact}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteMemory?.(mem.id)}
                  className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

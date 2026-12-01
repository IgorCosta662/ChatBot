import React, { useState, useEffect } from 'react';
import { X, RefreshCw, Smartphone, Monitor, Code2, Eye, Download, ExternalLink, Zap } from 'lucide-react';

export default function CanvasPanel({ artifact, onClose }) {
  const [code, setCode] = useState(artifact?.code || '');
  const [tab, setTab] = useState('preview'); // 'preview' | 'code'
  const [viewport, setViewport] = useState('desktop'); // 'desktop' | 'mobile'
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (artifact?.code) {
      setCode(artifact.code);
      setTab('preview');
    }
  }, [artifact]);

  if (!artifact) return null;

  const downloadHtml = () => {
    const blob = new Blob([code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'omnibot-canvas-app.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const openNewTab = () => {
    const blob = new Blob([code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  return (
    <div className="w-full lg:w-[46%] xl:w-[48%] border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col h-full shadow-2xl z-20">
      {/* Header */}
      <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/80">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-indigo-400" />
          <span className="font-semibold text-sm">Canvas Live Preview</span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex bg-slate-200 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setTab('preview')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-medium transition ${
                tab === 'preview'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> App
            </button>
            <button
              type="button"
              onClick={() => setTab('code')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-medium transition ${
                tab === 'code'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" /> Editar Código
            </button>
          </div>

          <button
            type="button"
            onClick={() => setViewport(viewport === 'desktop' ? 'mobile' : 'desktop')}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
            title="Alternar Desktop / Mobile"
          >
            {viewport === 'desktop' ? <Monitor className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setRefreshKey(k => k + 1)}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
            title="Recarregar Preview"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={openNewTab}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
            title="Abrir em nova guia"
          >
            <ExternalLink className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={downloadHtml}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
            title="Baixar .html"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-500 hover:text-rose-400"
            title="Fechar Canvas"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 bg-slate-100 dark:bg-[#080c14] flex items-center justify-center overflow-hidden p-3">
        {tab === 'preview' ? (
          <div
            className={`h-full bg-white rounded-xl overflow-hidden shadow-2xl border border-slate-300 dark:border-slate-800 transition-all duration-300 ${
              viewport === 'mobile' ? 'w-[375px]' : 'w-full'
            }`}
          >
            <iframe
              key={refreshKey}
              title="OmniBot Canvas Sandbox"
              sandbox="allow-scripts allow-forms allow-modals"
              srcDoc={code}
              className="w-full h-full border-0"
            />
          </div>
        ) : (
          <textarea
            value={code}
            onChange={e => setCode(e.target.value)}
            spellCheck={false}
            className="w-full h-full rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs p-4 border border-slate-700 focus:outline-none focus:border-indigo-500 resize-none"
          />
        )}
      </div>
    </div>
  );
}

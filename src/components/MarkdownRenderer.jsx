import React, { useEffect, useId, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import mermaid from 'mermaid';
import { Copy, Check, Play, Code2, Eye, Download, GitFork } from 'lucide-react';

mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'strict',
  fontFamily: 'Inter, system-ui, sans-serif'
});

function sanitizeSvgMarkup(rawSvg = '') {
  return String(rawSvg || '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

function MermaidBlock({ chart }) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');
  const [showCode, setShowCode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function renderChart() {
      try {
        setError('');
        const { svg: rendered } = await mermaid.render(`mmd-${rawId}-${Date.now()}`, chart.trim());
        if (!cancelled) setSvg(sanitizeSvgMarkup(rendered));
      } catch (err) {
        if (!cancelled) setError('Diagrama em formatação ou sintaxe inválida');
      }
    }
    renderChart();
    return () => {
      cancelled = true;
    };
  }, [chart, rawId]);

  const downloadSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'diagrama-omnibot.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="my-4 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-slate-900 overflow-hidden shadow-lg">
      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-800/90 border-b border-slate-700/70 text-xs text-slate-300">
        <span className="font-semibold flex items-center gap-1.5 text-indigo-300">
          <GitFork className="w-3.5 h-3.5" /> Diagrama Mermaid
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCode(!showCode)}
            className="px-2 py-1 rounded bg-slate-700/70 hover:bg-slate-700 flex items-center gap-1 transition"
          >
            {showCode ? <Eye className="w-3.5 h-3.5" /> : <Code2 className="w-3.5 h-3.5" />}
            {showCode ? 'Visual' : 'Código'}
          </button>
          {svg && (
            <button
              type="button"
              onClick={downloadSvg}
              className="px-2 py-1 rounded bg-slate-700/70 hover:bg-slate-700 flex items-center gap-1 transition"
            >
              <Download className="w-3.5 h-3.5" /> SVG
            </button>
          )}
        </div>
      </div>

      {showCode || error ? (
        <pre className="p-4 text-xs text-slate-200 overflow-x-auto">{chart}</pre>
      ) : (
        <div
          className="p-5 flex justify-center overflow-x-auto bg-slate-950/70"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}
    </div>
  );
}

function CodeBlock({ language, code, onOpenCanvas }) {
  const [copied, setCopied] = useState(false);
  const lang = (language || 'text').toLowerCase();
  const canPreview = ['html', 'htm', 'svg'].includes(lang) || code.includes('<!DOCTYPE html>');

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const extMap = { html: 'html', javascript: 'js', js: 'js', python: 'py', css: 'css', json: 'json', sql: 'sql' };
    const ext = extMap[lang] || 'txt';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snippet-omnibot.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="my-3.5 rounded-xl overflow-hidden border border-slate-700/80 bg-[#0b101b] text-slate-100 shadow-md">
      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-800/90 border-b border-slate-700/70 text-xs">
        <span className="font-mono uppercase tracking-wider text-slate-400">{lang}</span>
        <div className="flex items-center gap-2">
          {canPreview && onOpenCanvas && (
            <button
              type="button"
              onClick={() => onOpenCanvas({ code, language: lang })}
              className="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium flex items-center gap-1 shadow-sm shadow-indigo-500/30 transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> Abrir no Canvas
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className="px-2 py-1 rounded bg-slate-700/70 hover:bg-slate-700 text-slate-200 flex items-center gap-1 transition"
            title="Baixar código"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="px-2 py-1 rounded bg-slate-700/70 hover:bg-slate-700 text-slate-200 flex items-center gap-1 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
      </div>
      <pre className="p-4 text-xs sm:text-[13px] leading-relaxed overflow-x-auto">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function MarkdownRenderer({ content, onOpenCanvas }) {
  return (
    <div className="markdown-body text-sm sm:text-[15px] text-slate-800 dark:text-slate-100 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          code({ inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const raw = String(children).replace(/\n$/, '');
            const isBlock = !inline && (match || raw.includes('\n'));

            if (isBlock) {
              const lang = match?.[1] || 'text';
              if (lang.toLowerCase() === 'mermaid') {
                return <MermaidBlock chart={raw} />;
              }
              return <CodeBlock language={lang} code={raw} onOpenCanvas={onOpenCanvas} />;
            }

            return (
              <code
                className="px-1.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 text-[0.88em] font-mono"
                {...props}
              >
                {children}
              </code>
            );
          }
        }}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}

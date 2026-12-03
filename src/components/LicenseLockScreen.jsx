import React, { useEffect, useState } from 'react';
import {
  Lock,
  KeyRound,
  QrCode,
  Copy,
  Check,
  RefreshCw,
  MessageCircle,
  ShieldAlert,
  Laptop
} from 'lucide-react';

export default function LicenseLockScreen({ licenseState, onActivate, onReverify }) {
  const [keyInput, setKeyInput] = useState(licenseState?.licenseKey || '');
  const [loading, setLoading] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [feedback, setFeedback] = useState('');

  const isExpiredOrBlocked =
    licenseState?.status === 'expired' || licenseState?.status === 'blocked';

  // AUTO-DESTRAVAMENTO EM TEMPO REAL: enquanto estiver na tela de bloqueio, checa a cada 4 segundos!
  // Assim que o cliente paga o PIX Automático OU você clica em "Desbloquear Agora / Pagou" no seu painel,
  // a tela abre sozinha sem o cliente precisar apertar nada!
  useEffect(() => {
    if (!licenseState?.licenseKey) return;
    const timer = setInterval(() => {
      onReverify?.().catch?.(() => {});
    }, 4000);
    return () => clearInterval(timer);
  }, [licenseState?.licenseKey]);

  const handleSubmitKey = async e => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    setLoading(true);
    setFeedback('');
    try {
      const res = await onActivate(keyInput.trim());
      if (!res?.valid) {
        setFeedback(res?.blockReason || 'Não foi possível ativar com esta chave.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCheckPayment = async () => {
    setLoading(true);
    setFeedback('');
    try {
      const res = await onReverify();
      if (!res?.valid) {
        setFeedback(
          res?.blockReason ||
            'Ainda consta pendente no sistema. Assim que o suporte liberar, clique aqui novamente!'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const supportDigits = String(licenseState?.supportWhatsApp || '').replace(/\D/g, '');
  const waSupportUrl = supportDigits
    ? `https://wa.me/${supportDigits}?text=${encodeURIComponent(
        `Olá! Preciso renovar/liberar minha licença do sistema (${licenseState?.companyName || keyInput || licenseState?.hwid}).`
      )}`
    : '';

  return (
    <div className="min-h-screen w-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-3xl bg-slate-900 border-2 border-slate-800 shadow-2xl overflow-hidden">
        {/* TOPO */}
        <div
          className={`p-6 text-center border-b border-slate-800 ${
            isExpiredOrBlocked
              ? 'bg-gradient-to-b from-rose-950/70 to-slate-900'
              : 'bg-gradient-to-b from-indigo-950/70 to-slate-900'
          }`}
        >
          <div
            className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center mb-3 shadow-lg ${
              isExpiredOrBlocked ? 'bg-rose-600 text-white' : 'bg-indigo-600 text-white'
            }`}
          >
            {isExpiredOrBlocked ? <Lock className="w-7 h-7" /> : <KeyRound className="w-7 h-7" />}
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold">
            {licenseState?.status === 'expired'
              ? 'Assinatura Mensal Vencida'
              : licenseState?.status === 'blocked'
              ? 'Sistema Temporariamente Bloqueado'
              : 'Ativação de Licença do Sistema'}
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-md mx-auto leading-relaxed">
            {licenseState?.blockReason ||
              'Insira sua chave de licença ativa para liberar todas as funções e os robôs automáticos.'}
          </p>

          {licenseState?.companyName && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/80 border border-slate-700 text-xs text-slate-300">
              <span>
                Empresa: <strong>{licenseState.companyName}</strong>
              </span>
              {Number(licenseState.monthlyPrice) > 0 && (
                <span className="text-emerald-400 font-bold">
                  • R$ {Number(licenseState.monthlyPrice).toFixed(2)}/mês
                </span>
              )}
            </div>
          )}
        </div>

        {/* CORPO: PAGAMENTO PIX DE RENOVAÇÃO OU INPUT DE CHAVE */}
        <div className="p-6 space-y-5">
          {(feedback || licenseState?.status === 'hwid_mismatch') && (
            <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{feedback || licenseState?.blockReason}</span>
            </div>
          )}

          {/* BLOCO DE PIX AUTOMÁTICO QUANDO VENCIDO / BLOQUEADO */}
          {isExpiredOrBlocked && licenseState?.pixCopyPaste && (
            <div className="p-5 rounded-2xl bg-slate-950 border border-emerald-500/40 text-center space-y-3">
              <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center justify-center gap-1.5">
                <QrCode className="w-4 h-4" /> Renove Agora via PIX para Destravar
              </div>

              {licenseState.pixQrDataUrl && (
                <div className="inline-block p-2.5 bg-white rounded-2xl shadow-lg">
                  <img
                    src={licenseState.pixQrDataUrl}
                    alt="QR Code PIX Renovação"
                    className="w-44 h-44"
                  />
                </div>
              )}

              <div className="text-left space-y-1.5">
                <label className="text-[11px] text-slate-400">
                  PIX Copia e Cola ({licenseState.vendorName || 'Renovação Mensal'}):
                </label>
                <textarea
                  readOnly
                  rows={2}
                  value={licenseState.pixCopyPaste}
                  className="w-full p-2 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono text-emerald-300 resize-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(licenseState.pixCopyPaste);
                    setCopiedPix(true);
                    setTimeout(() => setCopiedPix(false), 2000);
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  {copiedPix ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedPix ? 'Código PIX Copiado!' : 'Copiar PIX Copia e Cola'}
                </button>
              </div>
            </div>
          )}

          {/* BOTÃO JÁ PAGUEI + AVISO DE MONITORAMENTO AUTOMÁTICO */}
          {isExpiredOrBlocked && (
            <div className="space-y-2">
              <div className="text-[11px] text-emerald-400 flex items-center justify-center gap-2 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                Monitoramento automático ativo — ao pagar ou ser liberado, esta tela abre sozinha!
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleCheckPayment}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Verificando liberação...' : 'Já Regularizei — Verificar Agora'}
              </button>
            </div>
          )}

          {/* FORMULÁRIO DE CHAVE DE LICENÇA */}
          <form onSubmit={handleSubmitKey} className="space-y-2.5 pt-2 border-t border-slate-800">
            <label className="text-xs text-slate-400 font-semibold block">
              {isExpiredOrBlocked
                ? 'Ou insira uma nova Chave de Licença:'
                : 'Digite sua Chave de Licença (Ex: OMNI-XXXX-XXXX-XXXX):'}
            </label>
            <div className="flex gap-2">
              <input
                value={keyInput}
                onChange={e => setKeyInput(e.target.value.toUpperCase())}
                placeholder="OMNI-XXXX-XXXX-XXXX"
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono font-bold tracking-wider uppercase focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shrink-0 transition"
              >
                {loading ? 'Validando...' : 'Ativar Chave'}
              </button>
            </div>
          </form>

          {/* RODAPÉ COM SUPORTE E ID DO PC */}
          <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5 font-mono">
              <Laptop className="w-3.5 h-3.5 text-slate-500" /> ID deste PC: {licenseState?.hwid || '---'}
            </span>

            {waSupportUrl && (
              <a
                href={waSupportUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 font-bold flex items-center gap-1.5 transition"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Falar com Suporte / Enviar Comprovante
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

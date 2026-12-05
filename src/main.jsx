import React from 'react';
import ReactDOM from 'react-dom/client';
import 'katex/dist/katex.min.css';
import './index.css';
import App from './App.jsx';

// Interceptor transparente p/ enviar automaticamente Token de Sessão Admin e Empresa Ativa (X-Company-Id)
const nativeFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const urlStr = typeof input === 'string' ? input : input?.url || '';
  const isSameOriginApi = urlStr.startsWith('/api/');

  if (!isSameOriginApi) {
    return nativeFetch(input, init);
  }

  const headers = new Headers(init.headers || {});
  const token = localStorage.getItem('omnibot_studio_token') || '';
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const activeCompany = window.__OMNIBOT_ACTIVE_COMPANY__ || '';
  if (
    activeCompany &&
    !headers.has('X-Company-Id') &&
    !urlStr.startsWith('/api/companies')
  ) {
    headers.set('X-Company-Id', activeCompany);
  }

  const response = await nativeFetch(input, { ...init, headers });
  if (response.status === 401 && !urlStr.startsWith('/api/auth/login')) {
    try {
      const clone = response.clone();
      const errBody = await clone.json();
      window.dispatchEvent(
        new CustomEvent('omnibot:auth-required', { detail: errBody || {} })
      );
    } catch {
      window.dispatchEvent(new CustomEvent('omnibot:auth-required', { detail: {} }));
    }
  }
  return response;
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Controle de acesso do protótipo (Vercel Routing Middleware).
// Roda antes de qualquer arquivo ser entregue: sem a sessão válida, nada do site é servido.
//
// Variáveis de ambiente (Vercel → Settings → Environment Variables):
//   ACCESS_CODE     código que libera o acesso (obrigatória)
//   SESSION_SECRET  texto longo e aleatório para assinar a sessão (recomendada)
// Trocar qualquer uma das duas derruba todas as sessões abertas.

import { next } from '@vercel/functions';

export const config = { matcher: '/:path*' };

const COOKIE = 'tsuria_sessao';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 dias
const LOGIN = '/login.html';
const PUBLICO = new Set([LOGIN, '/favicon.ico']);

const enc = new TextEncoder();

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// comparação em tempo constante
function iguais(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function lerCookie(req, nome) {
  const raw = req.headers.get('cookie') || '';
  for (const parte of raw.split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === nome) return decodeURIComponent(v.join('='));
  }
  return null;
}

// só aceita destino interno, para não virar redirecionamento aberto
function destinoSeguro(v) {
  if (typeof v !== 'string' || !v.startsWith('/') || v.startsWith('//') || v.startsWith('/\\')) return '/';
  if (v.startsWith(LOGIN) || v.startsWith('/api/')) return '/';
  return v;
}

function redirecionar(url, status = 303, extra = {}) {
  return new Response(null, { status, headers: { Location: url, 'Cache-Control': 'no-store', ...extra } });
}

async function tokenEsperado(code) {
  const secret = process.env.SESSION_SECRET || code;
  return hmac(secret, 'acesso-v1:' + code);
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const path = url.pathname;
  const code = process.env.ACCESS_CODE;

  if (!code) {
    return new Response('Acesso não configurado: defina ACCESS_CODE nas variáveis de ambiente da Vercel.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const esperado = await tokenEsperado(code);
  const logado = iguais(lerCookie(request, COOKIE), esperado);

  // entrar
  if (path === '/api/entrar') {
    if (request.method !== 'POST') return redirecionar(LOGIN, 303);
    let informado = '';
    let destino = '/';
    try {
      const form = await request.formData();
      informado = String(form.get('codigo') || '').trim();
      destino = destinoSeguro(String(form.get('next') || '/'));
    } catch {}
    if (!iguais(informado, code)) {
      await new Promise((r) => setTimeout(r, 800)); // freia tentativas em sequência
      const q = new URLSearchParams({ erro: '1' });
      if (destino !== '/') q.set('next', destino);
      return redirecionar(`${LOGIN}?${q}`, 303);
    }
    const cookie = `${COOKIE}=${esperado}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
    return redirecionar(destino, 303, { 'Set-Cookie': cookie });
  }

  // sair
  if (path === '/api/sair') {
    const cookie = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
    return redirecionar(`${LOGIN}?saiu=1`, 303, { 'Set-Cookie': cookie });
  }

  // página de login e favicon são públicas
  if (PUBLICO.has(path)) {
    if (path === LOGIN && logado) return redirecionar(destinoSeguro(url.searchParams.get('next') || '/'), 303);
    return next({ headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
  }

  if (logado) return next({ headers: { 'X-Robots-Tag': 'noindex, nofollow' } });

  // sem sessão: nada é servido; vai para o login guardando o destino
  const q = new URLSearchParams();
  const alvo = path + url.search;
  if (alvo !== '/' && alvo !== '/index.html') q.set('next', alvo);
  return redirecionar(LOGIN + (q.toString() ? `?${q}` : ''), 307);
}

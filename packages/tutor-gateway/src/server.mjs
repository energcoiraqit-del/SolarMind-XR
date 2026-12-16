#!/usr/bin/env node
/**
 * SolarMind tutor gateway (MIT). No dependencies: node:http + global fetch.
 *
 *   POST /v1/tutor  { question, ctx, passages: [{ id, text }], sessionId? }  →  { answer, cite, ask }
 *   GET  /health    → 200 { ok: true, status: 'ok', mode, kb, llm }  or  503 { ok: false, status: 'degraded', ... }
 *
 * Any non-200 answer tells the browser to fall back to its offline retrieval answer.
 * The question text is never logged or stored.
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SESSION_RE, checkReply, checkRequest, clientIp, numbersGrounded, onTopic, parseKb, rateLimiter, safeFallback, screen, screenReply } from './guard.mjs';
import { askModel } from './llm.mjs';
import { mockReply } from './prompt.ar.mjs';

/** Request body limit in BYTES (an Arabic letter is 2 bytes in UTF-8). */
const MAX_BODY = 16 * 1024;
/** How long a /health result is reused, so /health cannot be used to flood llama-server. */
const HEALTH_CACHE_MS = 5000;
/** Hosts that only this machine can reach. */
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1']);

export function loadConfig(env = process.env, argv = process.argv) {
  const num = (v, d) => (Number.isFinite(Number(v)) && v !== '' && v !== undefined ? Number(v) : d);
  return {
    host: env.HOST || '127.0.0.1',
    port: num(env.PORT, 8787),
    mode: argv.includes('--mock') || env.MODE === 'mock' ? 'mock' : 'llm',
    llmUrl: env.LLM_URL || 'http://127.0.0.1:8080',
    llmKey: env.LLM_KEY || '',
    // A1 baseline: Qwen2.5-1.5B-Instruct on CPU. llama-server serves one model; the name is for logs.
    llmModel: env.LLM_MODEL || 'qwen2.5-1.5b-instruct',
    // Below the lab's 8 s fallback timeout: past that the browser has already shown its own answer.
    llmTimeoutMs: num(env.LLM_TIMEOUT_MS, 7000),
    healthTimeoutMs: num(env.HEALTH_TIMEOUT_MS, 2000),
    allowOrigins: (env.ALLOW_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
    // Requests with no Origin header (curl, scripts) are refused on /v1/tutor unless this is 1.
    allowNoOrigin: env.ALLOW_NO_ORIGIN === '1',
    // A whole class often shares one Wi-Fi IP, so the per-IP limit is generous and a
    // per-session budget (sessionId sent by the lab) keeps one trainee from using it all.
    ratePerMin: num(env.RATE_PER_MIN, 60),
    sessionPerMin: num(env.SESSION_RATE_PER_MIN, 8),
    maxConcurrent: num(env.MAX_CONCURRENT, 4),
    maxQuestion: num(env.MAX_QUESTION, 300),
    maxPassages: num(env.MAX_PASSAGES, 4),
    // scn:s1:why:overload (762) and scn:s1:why:bms (967 characters) were refused with 422 at the old 700.
    maxPassageChars: num(env.MAX_PASSAGE_CHARS, 1000),
    kbFile: env.KB_FILE || './kb.json',
    // Open TCP connections at once (slowloris / flood guard). Generous for a class of ~30.
    maxConnections: num(env.MAX_CONNECTIONS, 256),
    trustProxy: env.TRUST_PROXY === '1',
  };
}

export function loadKb(file) {
  const p = resolve(file);
  if (!existsSync(p)) return null;
  return parseKb(JSON.parse(readFileSync(p, 'utf8')));
}

/** Log only what is needed to run the service: no question text, no IP. */
const log = (status, reason, ms) => console.log(JSON.stringify({ t: new Date().toISOString(), status, reason, ms }));

export function createGateway(cfg, { kb = null, fetchImpl = fetch, quiet = false } = {}) {
  // Fail closed: in model mode the KB is what pins passages to the real lesson text and carries the
  // lab safety patterns. Without it the gateway would forward any text to the model, so refuse to run.
  if (cfg.mode !== "mock" && !kb) throw new Error("tutor-gateway: refusing to run in model mode without a kb (run \"npm run kb\" first)");
  // Mock mode answers with raw passages and skips the model: it is for tests and demos on this machine only.
  if (cfg.mode === 'mock' && !LOOPBACK.has(String(cfg.host ?? '127.0.0.1'))) throw new Error(`tutor-gateway: refusing to run in mock mode on a non-loopback host (${cfg.host})`);
  const allow = rateLimiter(cfg.ratePerMin);
  const allowSession = rateLimiter(cfg.sessionPerMin);
  let busy = 0;
  let health = { t: -Infinity, p: null };

  /** Is llama-server reachable and ready? Short timeout, result cached for a few seconds. */
  const upstream = () => {
    if (cfg.mode === 'mock') return Promise.resolve('mock');
    const now = Date.now();
    if (health.p && now - health.t < HEALTH_CACHE_MS) return health.p;
    const headers = cfg.llmKey ? { Authorization: `Bearer ${cfg.llmKey}` } : {};
    const p = fetchImpl(`${cfg.llmUrl.replace(/\/$/, '')}/health`, { headers, signal: AbortSignal.timeout(cfg.healthTimeoutMs) })
      .then((r) => (r.ok ? 'up' : 'down'), () => 'down');
    health = { t: now, p };
    return p;
  };

  const server = createServer(async (req, res) => {
    const t0 = Date.now();
    const origin = req.headers.origin;
    const originOk = !origin || cfg.allowOrigins.includes(origin);
    const send = (status, body, reason = '') => {
      const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
      if (origin && originOk) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' });
      res.writeHead(status, headers);
      res.end(body === null ? '' : JSON.stringify(body));
      if (!quiet) log(status, reason, Date.now() - t0);
    };

    if (!originOk) return send(403, { error: 'origin' }, 'origin');
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Origin': origin ?? '', 'Access-Control-Allow-Methods': 'POST, GET', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600', Vary: 'Origin' });
      return res.end();
    }
    if (req.method === 'GET' && req.url === '/health') {
      const llm = await upstream();
      if (llm === 'down') return send(503, { ok: false, status: 'degraded', mode: cfg.mode, kb: !!kb, llm }, 'health-degraded');
      return send(200, { ok: true, status: 'ok', mode: cfg.mode, kb: !!kb, llm }, 'health');
    }
    if (req.method !== 'POST' || req.url !== '/v1/tutor') return send(404, { error: 'not-found' }, 'not-found');
    if (!origin && !cfg.allowNoOrigin) return send(403, { error: 'origin' }, 'no-origin');

    const ip = clientIp(req.headers, req.socket.remoteAddress, cfg.trustProxy);
    if (!allow(ip)) return send(429, { error: 'rate' }, 'rate');
    if (busy >= cfg.maxConcurrent) return send(503, { error: 'busy' }, 'busy');

    const tooBig = () => {
      res.setHeader('Connection', 'close');
      return send(413, { error: 'too-big' }, 'too-big');
    };
    if (Number(req.headers['content-length']) > MAX_BODY) return tooBig();
    let raw = '';
    try {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length; // Buffer length = bytes, not characters
        if (bytes > MAX_BODY) return tooBig();
        chunks.push(chunk);
      }
      raw = Buffer.concat(chunks).toString('utf8');
    } catch {
      return send(400, { error: 'read' }, 'read');
    }
    let body;
    try { body = JSON.parse(raw); } catch { return send(400, { error: 'json' }, 'json'); }

    // Per-session budget: only when the lab sends a sessionId (random per tab, never logged).
    const sid = body && typeof body === 'object' ? body.sessionId : undefined;
    if (sid !== undefined && sid !== null) {
      if (typeof sid !== 'string' || !SESSION_RE.test(sid)) return send(422, { error: 'bad-session' }, 'bad-session');
      if (!allowSession(sid)) return send(429, { error: 'rate' }, 'rate-session');
    }

    const r = checkRequest(body, cfg, kb);
    if (!r.ok) return send(422, { error: r.reason }, r.reason);
    const verdict = screen(r.question, kb);
    if (verdict !== 'ok') return send(422, { error: 'refused' }, `refused-${verdict}`);
    if (!onTopic(r.question, r.passages)) return send(422, { error: 'off-topic' }, 'off-topic');

    // Checked again here, right before the increment: the body was read asynchronously, so a burst
    // of requests could all pass the early check above before any of them reached this line.
    if (busy >= cfg.maxConcurrent) return send(503, { error: 'busy' }, 'busy');
    busy++;
    // If the browser gives up (the lab waits 8 s) the socket closes: abort the llama-server call so the
    // model stops generating, and free this concurrency slot at once, without waiting for the model.
    let released = false;
    const release = () => { if (!released) { released = true; busy--; } };
    const gone = new AbortController();
    const onClose = () => {
      if (res.writableFinished) return;
      gone.abort();
      release();
      if (!quiet) log(499, 'client-closed', Date.now() - t0);
    };
    res.on('close', onClose);
    try {
      const out = cfg.mode === 'mock' ? { ok: true, value: mockReply(r.passages) } : await askModel(cfg, r.question, r.passages, fetchImpl, gone.signal);
      if (gone.signal.aborted) return; // nobody to answer; already logged as client-closed
      if (!out.ok) return send(502, { error: 'model' }, out.reason);
      const v = checkReply(out.value, r.passages, r.question);
      if (!v.ok) return send(422, { error: 'rejected' }, `rejected-${v.reason}`);
      // Output safety screen: a reply that encourages danger is replaced by the lab's safety wording.
      const unsafe = screenReply(`${v.reply.answer}\n${v.reply.ask}`);
      if (unsafe !== 'ok') {
        const fb = safeFallback(r.passages, kb);
        if (!numbersGrounded(`${fb.answer} ${fb.ask}`, r.passages[0].text)) return send(422, { error: 'rejected' }, `blocked-${unsafe}`);
        return send(200, fb, `blocked-${unsafe}`);
      }
      return send(200, v.reply, v.askReplaced ? 'ok-ask-replaced' : 'ok');
    } finally {
      res.off('close', onClose);
      release();
    }
  });
  // Slow-client limits: the whole request (headers + 16 KB body) must arrive quickly.
  server.headersTimeout = 10_000;
  server.requestTimeout = 15_000;
  server.keepAliveTimeout = 5_000;
  server.maxConnections = cfg.maxConnections ?? 256;
  return server;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const cfg = loadConfig();
  const kb = loadKb(cfg.kbFile);
  // Fail closed: in model mode the gateway only accepts passages that match the lab's real lesson text.
  if (!kb && cfg.mode === 'llm') {
    console.error(`kb file not found (${cfg.kbFile}). Run "npm run kb" first. Refusing to start in model mode without it.`);
    process.exit(1);
  }
  createGateway(cfg, { kb }).listen(cfg.port, cfg.host, () => {
    console.log(`tutor-gateway on http://${cfg.host}:${cfg.port} mode=${cfg.mode} kb=${kb ? 'on' : 'off'} origins=${cfg.allowOrigins.join(' ') || '(none)'}`);
    if (cfg.mode === 'llm') console.log(`model endpoint: ${cfg.llmUrl} (key ${cfg.llmKey ? 'set' : 'not set'})`);
  });
}

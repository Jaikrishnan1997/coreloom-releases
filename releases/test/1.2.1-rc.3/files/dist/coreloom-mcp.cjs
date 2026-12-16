"use strict";

// src/bridge.ts
var import_node_child_process = require("node:child_process");
var import_node_fs = require("node:fs");
var import_node_net = require("node:net");
var import_node_os = require("node:os");
var import_node_path = require("node:path");

// ../brand/src/brand.ts
var BRAND = Object.freeze({
  name: "Coreloom",
  // nameLong
  shortName: "Coreloom",
  // nameShort -> %APPDATA%\Coreloom
  applicationName: "coreloom",
  // CLI name, bin folder
  dataFolderName: ".coreloom",
  // %USERPROFILE%\.coreloom (extensions)
  urlProtocol: "coreloom",
  tagline: "ABAP, UI5 and AI in one place",
  mcpServerName: "coreloom",
  // never "abap-cockpit"
  builtinExtensionId: "coreloom.studio",
  publisher: "coreloom",
  /** npm scope of the workspace packages (renamed by tools/rename-brand.mjs together with this file). */
  npmScope: "@coreloom",
  /** Prefix of every MCP tool the engine adds on top of the cockpit catalog. */
  toolPrefix: "coreloom_",
  /** First token of every tool result envelope line (the cockpit's "[cockpit]" is rewritten to this). */
  envelopeTag: "[coreloom]",
  /** VS Code context key / command / configuration prefix. */
  commandPrefix: "coreloom",
  /** Prefix of the --cl-* CSS variables in webviews. */
  cssVarPrefix: "--cl-",
  /** Sub-protocol of the extension <-> engine WebSocket. */
  rpcSubprotocol: "coreloom-rpc-v1",
  /** Executable and installer file names. */
  files: {
    exe: "Coreloom.exe",
    cli: "coreloom-cli",
    bridge: "coreloom-mcp.cjs",
    setupPrefix: "Coreloom-Setup-"
  },
  win32: {
    mutexName: "coreloom",
    dirName: "Coreloom",
    nameVersion: "Coreloom",
    regValueName: "Coreloom",
    appUserModelId: "Coreloom.Coreloom",
    shellNameShort: "C&oreloom",
    // Distinct GUIDs, generated once (crypto.randomUUID, upper case), never reused from VS Code / VSCodium.
    // Plain single-brace form; the shell build escapes them for Inno Setup ({{...}}) itself.
    appId: "{04309860-EA09-4AE3-AD2B-CBF33DA56FF7}",
    x64AppId: "{73750566-881B-4792-AD9A-171433606632}",
    arm64AppId: "{C1A06A2E-48F8-40C1-BF3A-72933ED66F64}",
    userAppId: "{42E17EB9-C3CD-4CD6-AF5D-010333DEAC63}",
    x64UserAppId: "{EA99DEE6-D319-488A-815A-0873105DA364}",
    arm64UserAppId: "{89D9E57F-10C9-4A12-9D3C-778663177DA6}",
    installerAppId: "{6068B62B-C30B-47CD-988B-678043A04A26}"
    // Inno Setup AppId
  },
  urls: {
    // Appendix D 1: empty until the PO creates the release repo -> the updater shows "Updates not configured".
    updateFeed: "",
    docs: "https://example.invalid/coreloom/docs",
    licenses: "https://example.invalid/coreloom/licenses"
  },
  thirdParty: {
    claudeCodeExtensionId: "anthropic.claude-code",
    codexExtensionId: "openai.chatgpt",
    openVsxApi: "https://open-vsx.org/api"
  }
});

// ../brand/src/paths.ts
var APPDATA_DIR = BRAND.shortName;
var DATA_SUBDIR = "data";
var INSTALL_SUBDIR = `Programs\\${BRAND.win32.dirName}`;
var EXTENSIONS_SUBDIR = `${BRAND.dataFolderName}\\extensions`;
function resolveHome(env, lookup = () => process.getBuiltinModule("node:os").homedir()) {
  if (env.USERPROFILE || env.HOME) return env.USERPROFILE || env.HOME;
  try {
    const home = lookup();
    if (home) return home;
  } catch {
  }
  if (env.HOMEDRIVE && env.HOMEPATH) return env.HOMEDRIVE + env.HOMEPATH;
  throw new Error("Cannot determine the user home directory.");
}
function windowsPaths(env, lookup) {
  const join2 = (...p) => p.map((s, i) => i === 0 ? s.replace(/[\\/]+$/, "") : s.replace(/^[\\/]+|[\\/]+$/g, "")).join("\\");
  const root = join2(env.APPDATA, APPDATA_DIR);
  return {
    root,
    data: join2(root, DATA_SUBDIR),
    install: join2(env.LOCALAPPDATA, INSTALL_SUBDIR),
    extensions: join2(resolveHome(env, lookup), EXTENSIONS_SUBDIR)
  };
}
var NODE_MODE_ENV = Object.freeze({ ELECTRON_RUN_AS_NODE: "1" });
function nodeModeArgs(script, args = []) {
  return [script, ...args];
}

// src/bridge.ts
var ENGINE_RESTARTED_CODE = -32e3;
var ENGINE_RESTARTED_TEXT = `${BRAND.name} engine restarted, please retry`;
var RECONNECTED_TEXT = `${BRAND.name} reconnected: the connection to the engine broke during this call (the engine did not restart) - the call may have run; check before you retry`;
var MAX_REPLAYS = 3;
var TOKEN_REF = ["secrets", "app-token.dpapi"];
var DATA_DIR_ENV = `${BRAND.applicationName.toUpperCase()}_DATA_DIR`;
function defaultDataDir(env = process.env, platform = process.platform) {
  if (env[DATA_DIR_ENV]) return env[DATA_DIR_ENV];
  if (platform === "win32" && env.APPDATA && env.LOCALAPPDATA) return windowsPaths({ ...env, APPDATA: env.APPDATA, LOCALAPPDATA: env.LOCALAPPDATA }).data;
  return (0, import_node_path.join)(resolveHome(env), ".config", BRAND.shortName, DATA_SUBDIR);
}
var CHAT_ID_ENV = `${BRAND.applicationName.toUpperCase()}_CHAT_ID`;
var BRIDGE_REVISION = "2";
var SURFACE_TOKEN_ENV = `${BRAND.applicationName.toUpperCase()}_SURFACE_TOKEN`;
var CODE_MODE_ENV = `${BRAND.applicationName.toUpperCase()}_CODE_MODE`;
function codeModeArg(v) {
  return v === "1" ? true : v === "0" ? false : void 0;
}
function surfaceArg(v) {
  return v === "assistant" || v === "headless" ? v : "panel";
}
var DECRYPT_PS = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$e = (Get-Content -Raw -LiteralPath $env:BRIDGE_TOKEN_FILE).Trim()
$s = ConvertTo-SecureString -String $e
$b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
try { [Console]::Out.Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($b)) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
`;
function readTokenFile(file) {
  if (process.platform !== "win32") return Promise.resolve((0, import_node_fs.readFileSync)(file, "utf8").trim());
  return new Promise((resolve, reject) => {
    const ps = (0, import_node_child_process.spawn)("powershell.exe", ["-NoLogo", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", Buffer.from(DECRYPT_PS, "utf16le").toString("base64")], {
      env: { ...process.env, BRIDGE_TOKEN_FILE: file },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"]
    });
    let out = "";
    ps.stdout.setEncoding("utf8").on("data", (d) => out += d);
    const t = setTimeout(() => ps.kill(), 2e4);
    ps.on("error", reject);
    ps.on("close", (code) => {
      clearTimeout(t);
      if (code === 0 && out) resolve(out.trim());
      else reject(new Error(`the engine token could not be decrypted (PowerShell exit ${code})`));
    });
  });
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var sleepSignal = (ms, signal) => new Promise((r) => {
  if (signal.aborted) return r();
  const onAbort = () => {
    clearTimeout(t);
    r();
  };
  const t = setTimeout(() => {
    signal.removeEventListener("abort", onAbort);
    r();
  }, ms);
  signal.addEventListener("abort", onAbort, { once: true });
});
var INIT_METHODS = /* @__PURE__ */ new Set(["initialize", "notifications/initialized"]);
var isInitMsg = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && typeof v.method === "string" && INIT_METHODS.has(v.method);
function isInitLine(line) {
  let parsed;
  try {
    parsed = JSON.parse(line);
  } catch {
    return false;
  }
  return Array.isArray(parsed) ? parsed.some(isInitMsg) : isInitMsg(parsed);
}
function dispatchStdioLine(line, handle, state) {
  if (isInitLine(line)) state.chain = state.chain.then(() => handle(line));
  else void state.chain.then(() => handle(line));
}
function parseSse(buf) {
  const out = [];
  const norm = buf.replace(/\r\n/g, "\n");
  const parts = norm.split("\n\n");
  const rest = parts.pop() ?? "";
  for (const ev of parts) {
    const data = ev.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).replace(/^ /, "")).join("\n");
    if (data) out.push(data);
  }
  return [out, rest];
}
var Bridge = class {
  constructor(write, o = {}) {
    this.write = write;
    this.o = o;
    this.dataDir = o.dataDir ?? defaultDataDir();
  }
  write;
  o;
  endpoint;
  session;
  protocolVersion;
  initParams;
  initialized = false;
  reconnecting;
  /** [rc3 R4] the last reconnect reached the same engine (pid + startedAt): the bridge says "reconnected", not "engine restarted" */
  lastSameEngine;
  /** [B4 R4] sentTo: the engine (pid + startedAt) the request went out to - what "did the engine restart?" is judged against */
  inflight = /* @__PURE__ */ new Map();
  /** [round 8 issue 8] tools the engine marks read-only (tools/list annotations): safe to send again after a restart */
  readOnlyTools = /* @__PURE__ */ new Set();
  sse;
  closed = false;
  dataDir;
  log(level, msg, fields) {
    this.o.log?.(level, msg, fields);
  }
  send(m) {
    const tools = m.result?.tools;
    if (Array.isArray(tools)) {
      for (const t of tools) if (t?.name && t.annotations?.readOnlyHint === true) this.readOnlyTools.add(t.name);
    }
    if (!this.closed) this.write(JSON.stringify(m) + "\n");
  }
  /** [round 8 issue 8] a request that may be sent again to the new engine even if the old one received it */
  replayable(m) {
    if (m.method === "tools/list" || m.method === "prompts/list" || m.method === "resources/list" || m.method === "ping") return true;
    const name = m.params?.name;
    return m.method === "tools/call" && typeof name === "string" && this.readOnlyTools.has(name);
  }
  // ------------------------------------------------------------------ engine discovery / start
  async discover(healthMs = 2e3) {
    const file = (0, import_node_path.join)(this.dataDir, "engine.json");
    let info;
    try {
      info = JSON.parse((0, import_node_fs.readFileSync)(file, "utf8"));
    } catch {
      return void 0;
    }
    try {
      const r = await fetch(`http://127.0.0.1:${info.port}/health`, { signal: AbortSignal.timeout(healthMs) });
      if (!(await r.json()).ok) return void 0;
    } catch {
      return void 0;
    }
    const token = await (this.o.readToken ?? readTokenFile)((0, import_node_path.join)(this.dataDir, ...TOKEN_REF));
    return { port: info.port, pid: info.pid, startedAt: info.startedAt, token };
  }
  startEngine() {
    const script = this.o.engineScript ?? (0, import_node_path.join)(__dirname_(), "engine.mjs");
    if (!(0, import_node_fs.existsSync)(script)) throw new Error(`engine script not found: ${script}`);
    (0, import_node_fs.mkdirSync)((0, import_node_path.join)(this.dataDir, "logs"), { recursive: true });
    const out = (0, import_node_fs.openSync)((0, import_node_path.join)(this.dataDir, "logs", `engine-stdio-${process.pid}.log`), "a");
    const child = (0, import_node_child_process.spawn)(this.o.execPath ?? process.execPath, nodeModeArgs(script, ["--data-dir", this.dataDir, "--started-by", "bridge", ...this.o.engineArgs ?? []]), {
      detached: true,
      windowsHide: true,
      stdio: ["ignore", out, out],
      env: { ...process.env, ...NODE_MODE_ENV }
    });
    child.unref();
    this.log("info", "engine started", { pid: child.pid });
  }
  /**
   * The engine endpoint; starts the engine if needed and waits for it.
   * [round 29] Live (10 Nov, 10:47): /health of the running engine answered after more than 2 s, so the bridge started a
   * second engine; that one found the running engine and exited ("engine already running") WITHOUT rewriting
   * engine.json, and the bridge kept waiting for a new engine.json: "the engine did not start within 15 s", MCP
   * initialize failed and the chat sat at "Starting Claude Code...". Now: an engine whose process is alive is asked again
   * with a longer health timeout before anything is spawned, and while waiting the bridge attaches to whichever engine
   * answers (the spawned one or the one already running), checking every second, not only when engine.json changes.
   */
  async ensureEngine() {
    const found = await this.discover();
    if (found) return found;
    const live = this.runningPid();
    const accepting = live !== void 0 && await this.enginePortOpen();
    if (live !== void 0 && !accepting) this.log("info", "engine.json names a live process whose port is closed (a stale file, or an engine that is ending)", { pid: live });
    if (live !== void 0 && accepting) {
      for (const ms of [5e3, 1e4]) {
        const slow = await this.discover(ms);
        if (slow) {
          this.log("info", "engine answered late; attached to it", { port: slow.port });
          return slow;
        }
      }
      this.log("warn", "engine process alive but not answering; not starting a second engine", { pid: live });
      const deadline2 = Date.now() + (this.o.startTimeoutMs ?? 3e4);
      let still = true;
      while (Date.now() < deadline2) {
        await sleep(1e3);
        const e = await this.discover(3e3);
        if (e) return e;
        still = this.runningPid() !== void 0 && await this.enginePortOpen();
        if (!still) break;
      }
      if (still) throw new Error(`the ${BRAND.name} engine (pid ${live}) is running but does not answer; a second engine is not started next to it - wait or restart ${BRAND.name}`);
    }
    if (this.o.spawnEngine === false) throw new Error("engine not running");
    this.log("info", "no running engine found; starting one", { engineJson: (0, import_node_fs.existsSync)((0, import_node_path.join)(this.dataDir, "engine.json")) });
    const file = (0, import_node_path.join)(this.dataDir, "engine.json");
    const before = (0, import_node_fs.existsSync)(file) ? (0, import_node_fs.statSync)(file).mtimeMs : 0;
    this.startEngine();
    const limit = this.o.startTimeoutMs ?? 3e4;
    const deadline = Date.now() + limit;
    let tick = 0;
    while (Date.now() < deadline) {
      await sleep(250);
      tick++;
      const changed = (0, import_node_fs.existsSync)(file) && (0, import_node_fs.statSync)(file).mtimeMs !== before;
      if (changed || tick % 4 === 0) {
        const e = await this.discover(changed ? 2e3 : 3e3);
        if (e) return e;
      }
    }
    throw new Error(`the engine did not start or answer within ${Math.round(limit / 1e3)} s (see logs/engine-*.jsonl)`);
  }
  /** the pid of engine.json when that process is alive (undefined: no file, or the process is gone) */
  runningPid() {
    try {
      const info = JSON.parse((0, import_node_fs.readFileSync)((0, import_node_path.join)(this.dataDir, "engine.json"), "utf8"));
      if (typeof info.pid !== "number" || info.pid <= 0) return void 0;
      process.kill(info.pid, 0);
      return info.pid;
    } catch (e) {
      return e.code === "EPERM" ? -1 : void 0;
    }
  }
  /** [fix review 13 Nov] does the port of engine.json accept a TCP connection (within ms)? */
  enginePortOpen(ms = 1500) {
    let port;
    try {
      port = JSON.parse((0, import_node_fs.readFileSync)((0, import_node_path.join)(this.dataDir, "engine.json"), "utf8")).port;
    } catch {
      return Promise.resolve(false);
    }
    if (typeof port !== "number" || !Number.isInteger(port) || port <= 0 || port > 65535) return Promise.resolve(false);
    return new Promise((res) => {
      const s = (0, import_node_net.connect)({ host: "127.0.0.1", port });
      const done = (ok) => {
        s.removeAllListeners();
        s.destroy();
        res(ok);
      };
      s.setTimeout(ms, () => done(false));
      s.once("connect", () => done(true));
      s.once("error", () => done(false));
    });
  }
  // ------------------------------------------------------------------ HTTP
  headers() {
    const h = { Authorization: `Bearer ${this.endpoint.token}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
    if (this.session) h["mcp-session-id"] = this.session;
    if (this.protocolVersion) h["mcp-protocol-version"] = this.protocolVersion;
    h["x-coreloom-surface"] = this.o.surface ?? "panel";
    if (this.o.surfaceToken && this.o.surface && this.o.surface !== "panel") h["x-coreloom-surface-token"] = this.o.surfaceToken;
    if (this.o.chatId && /^[A-Za-z0-9_-]{1,80}$/.test(this.o.chatId)) h["x-coreloom-chat"] = this.o.chatId;
    if (this.o.codeMode !== void 0) h["x-coreloom-code-mode"] = this.o.codeMode ? "1" : "0";
    h["x-coreloom-bridge"] = BRIDGE_REVISION;
    return h;
  }
  url() {
    return `http://127.0.0.1:${this.endpoint.port}/mcp`;
  }
  /** POST one message; the answers (JSON or SSE) are passed to onMessage. Throws a LostError when the engine/session is gone. */
  async post(m, onMessage, signal) {
    let res;
    const sent = this.session;
    const to = engineId(this.endpoint);
    try {
      res = await fetch(this.url(), { method: "POST", headers: this.headers(), body: JSON.stringify(m), signal });
    } catch (e) {
      if (e.name === "AbortError") throw e;
      const code = causeCode(e);
      throw new LostError(`${String(e.message ?? e)}${code ? ` (${code})` : ""}`, code === "ECONNREFUSED", sent, to);
    }
    if (res.status === 404 && this.session) throw new LostError("session not found", true, sent, to);
    if (res.status === 401) throw new LostError("token rejected", true, sent, to);
    const sid = res.headers.get("mcp-session-id");
    if (sid) this.session = sid;
    const ct = res.headers.get("content-type") ?? "";
    if (res.status === 202 || !res.body) return res;
    if (ct.includes("text/event-stream")) {
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (; ; ) {
        let chunk;
        try {
          chunk = await reader.read();
        } catch (e) {
          if (e.name === "AbortError") throw e;
          const code = causeCode(e);
          throw new LostError(`stream ended${code ? ` (${code})` : ""}`, false, sent, to);
        }
        if (chunk.done) break;
        buf += dec.decode(chunk.value, { stream: true });
        const [msgs, rest] = parseSse(buf);
        buf = rest;
        for (const t of msgs) for (const x of [JSON.parse(t)].flat()) onMessage(x);
      }
      return res;
    }
    const text = await res.text();
    if (text.trim()) for (const x of [JSON.parse(text)].flat()) onMessage(x);
    return res;
  }
  /** Initialize a session with the stdio client's original params. */
  async initSession(forward) {
    this.session = void 0;
    this.protocolVersion = void 0;
    let answer;
    await this.post({ jsonrpc: "2.0", id: forward ?? `bridge-init-${Date.now()}`, method: "initialize", params: this.initParams }, (x) => {
      if (x.id !== void 0 && x.id !== null && ("result" in x || "error" in x)) answer = x;
      else this.send(x);
    });
    const r = answer?.result;
    if (r?.protocolVersion) this.protocolVersion = r.protocolVersion;
    if (forward !== void 0 && answer) this.send(answer);
    if (!answer || answer.error) throw new Error("initialize failed");
    if (this.initialized || forward === void 0) await this.post({ jsonrpc: "2.0", method: "notifications/initialized" }, (x) => this.send(x));
    this.openSse();
  }
  /** Server-initiated messages (notifications) on the standalone GET stream; best effort. */
  openSse() {
    this.sse?.abort();
    if (this.closed || !this.endpoint) {
      this.sse = void 0;
      return;
    }
    const ctl = new AbortController();
    this.sse = ctl;
    const ep = this.endpoint;
    const epId = engineId(ep);
    const sid = this.session;
    const { minMs, maxMs } = this.o.sseReconnect ?? { minMs: 500, maxMs: 3e4 };
    const stale = () => this.closed || ctl.signal.aborted || this.sse !== ctl || !sameEngineId(engineId(this.endpoint), epId) || this.endpoint?.port !== ep.port || this.session !== sid;
    void (async () => {
      let wait = minMs;
      while (!stale()) {
        let gotEvent = false;
        try {
          const res = await fetch(this.url(), { method: "GET", headers: { ...this.headers(), Accept: "text/event-stream" }, signal: ctl.signal });
          if (res.status === 404 || res.status === 405) {
            void res.body?.cancel().catch(() => void 0);
            return;
          }
          if (res.ok && res.body) {
            const reader = res.body.getReader();
            const dec = new TextDecoder();
            let buf = "";
            for (; ; ) {
              const c = await reader.read();
              if (c.done) break;
              buf += dec.decode(c.value, { stream: true });
              const [msgs, rest] = parseSse(buf);
              buf = rest;
              for (const t of msgs) {
                gotEvent = true;
                let parsed;
                try {
                  parsed = JSON.parse(t);
                } catch {
                  this.log("debug", "sse: skipping malformed event");
                  continue;
                }
                for (const x of [parsed].flat()) this.send(x);
              }
            }
          } else {
            void res.body?.cancel().catch(() => void 0);
          }
        } catch {
        }
        if (stale()) return;
        if (gotEvent) wait = minMs;
        await sleepSignal(wait, ctl.signal);
        if (stale()) return;
        wait = Math.min(maxMs, wait * 2);
      }
    })();
  }
  // ------------------------------------------------------------------ reconnect
  reconnect(reason, notDelivered = false) {
    if (this.reconnecting) return this.reconnecting;
    const before = this.endpoint;
    this.log("warn", "engine connection lost; reconnecting", { reason, delivered: notDelivered ? "no" : "maybe", inflight: this.inflight.size, inflightTools: [...this.inflight.values()].map((f) => toolName(f.msg) ?? f.msg.method).slice(0, 10), ...before ? { pid: before.pid, startedAt: before.startedAt } : {} });
    const again = [];
    const answer = [];
    if (!notDelivered) {
      for (const [id, f] of this.inflight) {
        f.ctl.abort();
        if (this.replayable(f.msg) && f.attempt < MAX_REPLAYS) again.push({ line: f.line, attempt: f.attempt + 1, id });
        else answer.push({ id, tool: toolName(f.msg) ?? String(f.msg.method), ...f.sentTo ? { sentTo: f.sentTo } : {} });
      }
      this.inflight.clear();
    }
    this.sse?.abort();
    const t = this.o.reconnect ?? { minMs: 500, maxMs: 5e3, giveUpMs: 12e4 };
    this.reconnecting = (async () => {
      const deadline = Date.now() + t.giveUpMs;
      let wait = t.minMs;
      for (; ; ) {
        try {
          this.endpoint = await this.ensureEngine();
          if (this.initParams) await this.initSession();
          const sameEngine = !!before && before.pid === this.endpoint.pid && before.startedAt === this.endpoint.startedAt;
          this.lastSameEngine = sameEngine;
          this.log("info", "reconnected", { port: this.endpoint.port, pid: this.endpoint.pid, startedAt: this.endpoint.startedAt, sameEngine });
          const now = engineId(this.endpoint);
          for (const a of answer) {
            const same = sameEngineId(a.sentTo ?? engineId(before), now);
            this.log("warn", `request in flight answered by the bridge: ${same ? "reconnected" : "engine restarted"}`, { tool: a.tool });
            this.send({ jsonrpc: "2.0", id: a.id, error: { code: ENGINE_RESTARTED_CODE, message: same ? RECONNECTED_TEXT : ENGINE_RESTARTED_TEXT } });
          }
          if (this.initialized) this.send({ jsonrpc: "2.0", method: "notifications/tools/list_changed" });
          for (const a of again) void this.handle(a.line, a.attempt);
          return;
        } catch (e) {
          if (Date.now() > deadline) {
            for (const a of [...again, ...answer]) this.send({ jsonrpc: "2.0", id: a.id, error: { code: -32603, message: `${BRAND.name} engine is not reachable: ${String(e.message ?? e)}` } });
            throw new Error(`the engine is not reachable: ${String(e.message ?? e)}`);
          }
          await sleep(wait);
          wait = Math.min(t.maxMs, wait * 2);
        }
      }
    })().finally(() => this.reconnecting = void 0);
    return this.reconnecting;
  }
  // ------------------------------------------------------------------ stdio messages
  async handle(line, attempt = 0) {
    let m;
    try {
      m = JSON.parse(line);
    } catch {
      return this.send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    }
    const isReq = m.method !== void 0 && m.id !== void 0 && m.id !== null;
    try {
      if (this.reconnecting) await this.reconnecting;
      this.endpoint ??= await this.ensureEngine();
      if (m.method === "initialize" && isReq) {
        this.initParams = m.params;
        await this.initSession(m.id);
        return;
      }
      if (m.method === "notifications/initialized") {
        this.initialized = true;
        await this.post(m, (x) => this.send(x));
        return;
      }
      await this.forward(m, isReq, line, attempt);
    } catch (e) {
      if (e instanceof LostError) {
        if ((e.notDelivered || this.replayable(m)) && isReq && attempt < MAX_REPLAYS) {
          try {
            const renewed = e.notDelivered && e.session !== void 0 && this.session !== e.session;
            if (!renewed) await this.reconnect(e.message, e.notDelivered);
            return await this.handle(line, attempt + 1);
          } catch (e2) {
            this.log("error", "reconnect failed", { error: String(e2.message) });
            this.send({ jsonrpc: "2.0", id: m.id, error: { code: -32603, message: `${BRAND.name} engine is not reachable: ${String(e2.message ?? e2)}` } });
            return;
          }
        }
        try {
          await this.reconnect(e.message, e.notDelivered);
        } catch (e2) {
          this.log("error", "reconnect failed", { error: String(e2.message) });
          if (isReq) this.send({ jsonrpc: "2.0", id: m.id, error: { code: -32603, message: `${BRAND.name} engine is not reachable: ${String(e2.message ?? e2)}` } });
          return;
        }
        if (isReq) {
          const restarted = e.sentTo ? !sameEngineId(e.sentTo, engineId(this.endpoint)) : this.lastSameEngine !== true;
          this.log("warn", `request answered by the bridge: ${restarted ? "engine restarted" : "reconnected"}`, { method: m.method, tool: toolName(m), reason: e.message });
          this.send({ jsonrpc: "2.0", id: m.id, error: { code: ENGINE_RESTARTED_CODE, message: restarted ? ENGINE_RESTARTED_TEXT : RECONNECTED_TEXT } });
        }
        return;
      }
      if (e.name === "AbortError") return;
      if (m.method === "initialize" && isReq && attempt === 0 && !this.endpoint) {
        this.log("warn", "initialize: engine not reached, trying once more", { error: String(e.message ?? e) });
        return await this.handle(line, attempt + 1);
      }
      if (isReq) this.send({ jsonrpc: "2.0", id: m.id, error: { code: -32603, message: String(e.message ?? e) } });
      this.log("error", "request failed", { method: m.method, tool: toolName(m), error: String(e.message ?? e) });
    }
  }
  async forward(m, isReq, line = JSON.stringify(m), attempt = 0) {
    const ctl = new AbortController();
    if (isReq) this.inflight.set(m.id, { ctl, line, msg: m, attempt, ...this.endpoint ? { sentTo: engineId(this.endpoint) } : {} });
    let answered = false;
    try {
      const res = await this.post(
        m,
        (x) => {
          if (isReq && x.id === m.id && ("result" in x || "error" in x)) answered = true;
          this.send(x);
        },
        ctl.signal
      );
      if (isReq && !answered) this.send({ jsonrpc: "2.0", id: m.id, error: { code: -32603, message: `the engine answered HTTP ${res.status}` } });
    } finally {
      if (isReq) this.inflight.delete(m.id);
    }
  }
  close() {
    this.closed = true;
    this.sse?.abort();
    for (const c of this.inflight.values()) c.ctl.abort();
  }
};
var LostError = class extends Error {
  /** the engine never received the request (it can be sent again to the new engine); session: the one it went out on */
  constructor(message, notDelivered = false, session, sentTo) {
    super(message);
    this.notDelivered = notDelivered;
    this.session = session;
    this.sentTo = sentTo;
  }
  notDelivered;
  session;
  sentTo;
  name = "LostError";
};
function engineId(ep) {
  return ep ? { pid: ep.pid, startedAt: ep.startedAt } : void 0;
}
function sameEngineId(a, b) {
  return !!a && !!b && a.pid === b.pid && a.startedAt === b.startedAt;
}
function causeCode(e) {
  const c = e?.cause?.code ?? e?.code;
  return typeof c === "string" && /^[A-Z0-9_]{2,40}$/.test(c) ? c : void 0;
}
function __dirname_() {
  return typeof __dirname === "string" ? __dirname : (0, import_node_path.dirname)(process.argv[1] ?? ".");
}
function prepareBridgeHome(env, lookup, fail) {
  try {
    const home = resolveHome(env, lookup);
    env.USERPROFILE ||= home;
    env.HOME ||= home;
    return true;
  } catch (error) {
    fail(error.message);
    return false;
  }
}
function main(argv = process.argv.slice(2)) {
  if (!prepareBridgeHome(process.env, import_node_os.homedir, (message) => process.stderr.write(message + "\n"))) {
    process.exitCode = 1;
    return;
  }
  const arg = (n) => argv.includes(n) ? argv[argv.indexOf(n) + 1] : void 0;
  const dataDir = arg("--data-dir") ?? defaultDataDir();
  const logFile = (0, import_node_path.join)(dataDir, "logs", `bridge-${process.pid}.jsonl`);
  const log = (level, msg, fields) => {
    try {
      (0, import_node_fs.mkdirSync)((0, import_node_path.dirname)(logFile), { recursive: true });
      (0, import_node_fs.appendFileSync)(logFile, JSON.stringify({ ts: (/* @__PURE__ */ new Date()).toISOString(), level, mod: "bridge", msg, ...fields ?? {} }) + "\n");
    } catch {
    }
  };
  const bridge = new Bridge((l) => process.stdout.write(l), { dataDir, engineScript: arg("--engine"), engineArgs: argv.includes("--test-secrets") ? ["--test-secrets"] : [], log, surface: surfaceArg(arg("--surface")), ...process.env[SURFACE_TOKEN_ENV] ? { surfaceToken: process.env[SURFACE_TOKEN_ENV] } : {}, ...process.env[CHAT_ID_ENV] ? { chatId: process.env[CHAT_ID_ENV] } : {}, ...codeModeArg(process.env[CODE_MODE_ENV]) !== void 0 ? { codeMode: codeModeArg(process.env[CODE_MODE_ENV]) } : {} });
  let buf = "";
  const state = { chain: Promise.resolve() };
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      dispatchStdioLine(line, (l) => bridge.handle(l), state);
    }
  });
  process.stdin.on("end", () => {
    bridge.close();
    process.exit(0);
  });
  log("info", "bridge started", { dataDir });
}
function toolName(m) {
  const n = m.params?.name;
  return m.method === "tools/call" && typeof n === "string" ? n.slice(0, 80) : void 0;
}

// src/cli.ts
main();

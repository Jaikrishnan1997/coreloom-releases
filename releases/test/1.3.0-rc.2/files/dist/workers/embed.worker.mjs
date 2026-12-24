import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);

// workers/embed.worker.ts
import Module, { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { closeSync, existsSync, openSync, readFileSync, readSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parentPort } from "node:worker_threads";
var ONNX_FILE = join("onnx", "model_quantized.onnx");
var sharpStub = Object.assign(
  () => {
    throw new Error("image input is not supported by the embedding worker");
  },
  { default: void 0 }
);
function loadTransformers(runtime, threads) {
  const req = createRequire(import.meta.url);
  const tPath = req.resolve("@huggingface/transformers");
  const tReq = createRequire(tPath);
  let ort;
  if (runtime === "wasm") {
    const ortPath = tReq.resolve("onnxruntime-web");
    const web = tReq(ortPath);
    web.env.wasm.numThreads = threads;
    web.env.wasm.wasmPaths = `${pathToFileURL(dirname(ortPath)).href}/`;
    ort = web;
  }
  const m = Module;
  const orig = m._load;
  m._load = function(request, parent, isMain) {
    if (request === "onnxruntime-node" && ort) return ort;
    if (request === "sharp") return sharpStub;
    return orig.call(this, request, parent, isMain);
  };
  try {
    return tReq(tPath);
  } finally {
    m._load = orig;
  }
}
function findModel(id, dirs) {
  return dirs.find((d) => existsSync(join(d, ...id.split("/"), ONNX_FILE)));
}
function revOf(file) {
  const size = statSync(file).size;
  const buf = Buffer.alloc(Math.min(size, 1 << 20));
  const fd = openSync(file, "r");
  try {
    readSync(fd, buf, 0, buf.length, 0);
  } finally {
    closeSync(fd);
  }
  return createHash("sha256").update(buf).update(String(size)).digest("hex").slice(0, 16);
}
function pinCheck(id, file, pins) {
  const want = pins?.[id];
  if (!want) return void 0;
  try {
    const got = createHash("sha256").update(readFileSync(file)).digest("hex");
    return got === want ? void 0 : `${id}: sha256 ${got} of ${ONNX_FILE} does not match the pin ${want}`;
  } catch (e) {
    return `${id}: ${ONNX_FILE} could not be hashed (${String(e?.message ?? e).slice(0, 200)})`;
  }
}
var state;
var fetchCalls = 0;
async function init(m) {
  if (m.blockFetch) {
    globalThis.fetch = (() => {
      fetchCalls++;
      return Promise.reject(new Error("network access is blocked in the embedding worker"));
    });
  }
  const dir = findModel(m.model, m.modelDirs);
  if (!dir) throw new Error(`model ${m.model} not found (looked in: ${m.modelDirs.join("; ") || "no folder"})`);
  const t = loadTransformers(m.runtime, m.threads);
  const at = (d) => d.endsWith("/") || d.endsWith("\\") ? d : `${d}/`;
  t.env.allowLocalModels = true;
  t.env.allowRemoteModels = false;
  t.env.useFSCache = false;
  t.env.cacheDir = dir;
  t.env.localModelPath = at(dir);
  const sessionOptions = m.runtime === "native" ? { intraOpNumThreads: m.threads, interOpNumThreads: 1, executionProviders: ["cpu"], enableCpuMemArena: process.env.CORELOOM_ORT_ARENA === "1" } : void 0;
  const opts = { dtype: "q8", device: "cpu", local_files_only: true, ...sessionOptions ? { session_options: sessionOptions } : {} };
  const extractor = await t.pipeline("feature-extraction", m.model, opts);
  const s = { worker: m.worker ?? 0, extractor, served: 0 };
  const onnx = join(dir, ...m.model.split("/"), ONNX_FILE);
  const ready = { type: "ready", runtime: m.runtime, threads: m.threads, modelRev: revOf(onnx), worker: s.worker };
  const mismatch = [];
  const own = pinCheck(m.model, onnx, m.pins);
  if (own) mismatch.push(own);
  if (m.reranker && /ms[-_]?marco/i.test(m.reranker)) ready.rerankerError = `reranker ${m.reranker} is blocked (MS MARCO training data, non-commercial licence)`;
  else if (m.reranker) {
    const rdir = findModel(m.reranker, m.modelDirs);
    if (!rdir) ready.rerankerError = `reranker ${m.reranker} not installed`;
    else {
      try {
        t.env.localModelPath = at(rdir);
        const tokenizer = await t.AutoTokenizer.from_pretrained(m.reranker, { local_files_only: true });
        const model = await t.AutoModelForSequenceClassification.from_pretrained(m.reranker, opts);
        s.reranker = { tokenizer, model };
        const ronnx = join(rdir, ...m.reranker.split("/"), ONNX_FILE);
        ready.rerankerRev = revOf(ronnx);
        const r = pinCheck(m.reranker, ronnx, m.pins);
        if (r) mismatch.push(r);
      } catch (e) {
        ready.rerankerError = `reranker ${m.reranker} could not be loaded: ${String(e?.message ?? e).slice(0, 300)}`;
      }
    }
  }
  if (mismatch.length) ready.pinMismatch = mismatch;
  if (m.blockFetch) ready.fetchCalls = fetchCalls;
  parentPort.postMessage(ready);
  return s;
}
async function embed(s, m) {
  const max = m.maxTokens ?? 512;
  const tokens = m.texts.map((x) => s.extractor.tokenizer.encode(x).length);
  const r = await s.extractor(m.texts, { pooling: "mean", normalize: true, truncation: true, max_length: max });
  const dims = r.dims.at(-1);
  const vectors = [];
  for (let i = 0; i < m.texts.length; i++) vectors.push(r.data.slice(i * dims, (i + 1) * dims).buffer);
  s.served++;
  parentPort.postMessage({ type: "result", id: m.id, vectors, tokens, worker: s.worker, served: s.served, ...fetchCalls ? { fetchCalls } : {} }, vectors);
}
function count(s, m) {
  const tokens = m.texts.map((x) => s.extractor.tokenizer.encode(x).length);
  parentPort.postMessage({ type: "count-result", id: m.id, tokens, worker: s.worker });
}
async function rerank(s, m) {
  if (!s.reranker) throw new Error("the reranker is not loaded in this worker");
  if (m.docs.length === 0) {
    parentPort.postMessage({ type: "rerank-result", id: m.id, scores: [], worker: s.worker });
    return;
  }
  const { tokenizer, model } = s.reranker;
  const inputs = tokenizer(
    m.docs.map(() => m.query),
    { text_pair: m.docs, padding: true, truncation: true, max_length: m.maxTokens ?? 320 }
  );
  const { logits } = await model(inputs);
  const cols = logits.dims.at(-1) ?? 1;
  const scores = m.docs.map((_, i) => Number(logits.data[i * cols + (cols - 1)]));
  s.served++;
  parentPort.postMessage({ type: "rerank-result", id: m.id, scores, worker: s.worker });
}
var queue = Promise.resolve();
parentPort.on("message", (m) => {
  if (m.type === "init") {
    const p = init(m);
    state = p;
    p.catch((e) => parentPort.postMessage({ type: "init-error", error: String(e?.message ?? e), runtime: m.runtime, threads: m.threads }));
    return;
  }
  if (m.type === "__crash") process.exit(m.code ?? 3);
  if (m.type !== "embed" && m.type !== "rerank" && m.type !== "count") return;
  queue = queue.then(async () => {
    try {
      if (!state) throw new Error("the embedding worker was not initialised");
      const s = await state;
      if (m.type === "embed") await embed(s, m);
      else if (m.type === "count") count(s, m);
      else await rerank(s, m);
    } catch (e) {
      parentPort.postMessage({ type: "error", id: m.id, error: String(e?.message ?? e) });
    }
  });
});

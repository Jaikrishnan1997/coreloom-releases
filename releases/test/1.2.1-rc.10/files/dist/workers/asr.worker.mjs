import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);

// workers/asr.worker.ts
import Module, { createRequire } from "node:module";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { parentPort } from "node:worker_threads";

// src/voice/asrCore.ts
import { existsSync } from "node:fs";
import { join } from "node:path";

// ../cockpit-core/src/core/cut.ts
var CUT_MARK = "\u2026";
var STAND_OPEN = "\u27E6";
var STAND_CLOSE = "\u27E7";
var BOUNDARY = /[\s"'(),;:|⟦⟧]/;
var WORD_TAIL = /[^\s"'(),;:|⟦⟧]+$/;
function cutText(text, max) {
  const s = text ?? "";
  if (s.length <= max) return s;
  if (!(max >= 3)) return max >= 1 ? CUT_MARK : "";
  const room = Math.floor(max) - 2;
  let head = s.slice(0, room);
  const open = head.lastIndexOf(STAND_OPEN);
  if (open >= 0 && head.indexOf(STAND_CLOSE, open) < 0) head = head.slice(0, open);
  else if (!BOUNDARY.test(head.at(-1) ?? " ") && !BOUNDARY.test(s[room] ?? " ")) head = head.replace(WORD_TAIL, "");
  return `${head.trimEnd()} ${CUT_MARK}`;
}

// src/voice/asrCore.ts
var ASR_FILES = ["onnx/encoder_model_quantized.onnx", "onnx/decoder_model_merged_quantized.onnx"];
function findAsrModel(id, dirs) {
  return dirs.find((d) => ASR_FILES.every((f) => existsSync(join(d, ...id.split("/"), ...f.split("/")))));
}
function pipelineOptions(m) {
  return {
    dtype: "q8",
    device: "cpu",
    local_files_only: true,
    ...m.runtime === "native" ? { session_options: { intraOpNumThreads: m.threads, interOpNumThreads: 1, executionProviders: ["cpu"] } } : {}
  };
}
function transcribeOptions(language, samples) {
  const lang = /^[a-z]{2}$/.test(language) ? language : "en";
  return {
    language: lang,
    task: "transcribe",
    return_timestamps: false,
    no_repeat_ngram_size: 4,
    ...samples > 30 * 16e3 ? { chunk_length_s: 30, stride_length_s: 5 } : {}
  };
}
function asrHandler(load, post, now = () => performance.now()) {
  let asr;
  let runtime = "wasm";
  let queue = Promise.resolve();
  return (msg) => {
    if (msg.type === "init") {
      const t0 = now();
      const p2 = (async () => {
        try {
          const dir = findAsrModel(msg.model, msg.modelDirs);
          if (!dir) throw new Error(`speech model ${msg.model} not found (looked in: ${msg.modelDirs.join("; ") || "no folder"})`);
          asr = await load(msg, dir);
          runtime = msg.runtime;
          post({ type: "ready", runtime, ms: Math.round(now() - t0) });
        } catch (e) {
          post({ type: "init-error", error: cutText(String(e?.message ?? e), 400) });
        }
      })();
      queue = p2;
      return p2;
    }
    const run = async () => {
      const t0 = now();
      try {
        if (!asr) throw new Error("the speech model is not loaded");
        const out = await asr(msg.audio, transcribeOptions(msg.language, msg.audio.length));
        const text = (Array.isArray(out) ? out.map((o) => o.text).join(" ") : out.text).trim();
        post({ type: "result", id: msg.id, text, ms: Math.round(now() - t0) });
      } catch (e) {
        post({ type: "error", id: msg.id, error: cutText(String(e?.message ?? e), 400) });
      } finally {
        msg.audio.fill(0);
      }
    };
    const p = queue.then(run, run);
    queue = p;
    return p;
  };
}

// workers/asr.worker.ts
globalThis.fetch = (() => Promise.reject(new Error("network access is blocked in the speech worker")));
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
    if (request === "sharp") return {};
    return orig.call(this, request, parent, isMain);
  };
  try {
    return tReq(tPath);
  } finally {
    m._load = orig;
  }
}
var port = parentPort;
if (port) {
  const handle = asrHandler(
    async (m, dir) => {
      const t = loadTransformers(m.runtime, m.threads);
      t.env.allowLocalModels = true;
      t.env.allowRemoteModels = false;
      t.env.useFSCache = false;
      t.env.cacheDir = dir;
      t.env.localModelPath = dir.endsWith("/") || dir.endsWith("\\") ? dir : `${dir}/`;
      return t.pipeline("automatic-speech-recognition", m.model, pipelineOptions(m));
    },
    (out) => port.postMessage(out)
  );
  port.on("message", (msg) => void handle(msg));
}

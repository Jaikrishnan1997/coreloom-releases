import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);

// workers/ort-probe.ts
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
var TINY_ONNX_B64 = "CAcSCGNvcmVsb29tOkUKGgoBeBIBeRoIaWRlbnRpdHkiCElkZW50aXR5EgVwcm9iZVoPCgF4EgoKCAgBEgQKAggBYg8KAXkSCgoICAESBAoCCAFCBAoAEA0=";
function arg(name) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : void 0;
}
function print(o) {
  process.stdout.write(`${JSON.stringify(o)}
`);
}
function ortDir() {
  try {
    const req = createRequire(import.meta.url);
    const tReq = createRequire(req.resolve("@huggingface/transformers"));
    return dirname(tReq.resolve("onnxruntime-node/package.json"));
  } catch {
    return void 0;
  }
}
function missingDll(dir, error) {
  if (!dir || process.platform !== "win32") return void 0;
  const bin = join(dir, "bin", "napi-v6", process.platform, process.arch);
  for (const f of ["onnxruntime_binding.node", "onnxruntime.dll"]) if (!existsSync(join(bin, f))) return f;
  if (/could not be found|cannot find|126/i.test(error) && !existsSync(join(bin, "DirectML.dll"))) return "DirectML.dll";
  return void 0;
}
async function main() {
  const dir = ortDir();
  let ort;
  try {
    const req = createRequire(import.meta.url);
    ort = createRequire(req.resolve("@huggingface/transformers"))("onnxruntime-node");
  } catch (e) {
    const error = String(e?.message ?? e).split(/\r?\n/)[0].slice(0, 300);
    const dll = missingDll(dir, error);
    print({ ok: false, error, ...dll ? { missingDll: dll } : {} });
    process.exitCode = 1;
    return;
  }
  try {
    const tiny = arg("--model");
    const bytes = tiny && existsSync(tiny) ? new Uint8Array(readFileSync(tiny)) : new Uint8Array(Buffer.from(TINY_ONNX_B64, "base64"));
    const s = await ort.InferenceSession.create(bytes, { intraOpNumThreads: 1, interOpNumThreads: 1, executionProviders: ["cpu"] });
    const out = await s.run({ x: new ort.Tensor("float32", new Float32Array([42]), [1]) });
    if (Number(out.y?.data[0]) !== 42) throw new Error("the probe model returned a wrong value");
    const r = { ok: true, version: ort.env.versions?.node ?? ort.env.versions?.common, ...dir ? { dllDir: join(dir, "bin", "napi-v6", process.platform, process.arch) } : {} };
    const full = arg("--full");
    if (full && existsSync(full)) {
      const t0 = performance.now();
      const fs = await ort.InferenceSession.create(full, { intraOpNumThreads: 1, interOpNumThreads: 1, executionProviders: ["cpu"] });
      const ids = [2n, 4n, 5n, 3n];
      const feeds = {};
      for (const n of fs.inputNames) {
        const v = n === "input_ids" ? ids : n === "attention_mask" ? ids.map(() => 1n) : ids.map(() => 0n);
        feeds[n] = new ort.Tensor("int64", BigInt64Array.from(v), [1, ids.length]);
      }
      const fo = await fs.run(feeds);
      const first = fo[fs.outputNames[0]];
      if (!first || !Number.isFinite(Number(first.data[0]))) throw new Error("the embedding model returned no finite output");
      r.fullMs = Math.round(performance.now() - t0);
    }
    print(r);
  } catch (e) {
    print({ ok: false, error: String(e?.message ?? e).split(/\r?\n/)[0].slice(0, 300) });
    process.exitCode = 1;
  }
}
await main();
export {
  TINY_ONNX_B64
};

import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);

// workers/mask.worker.ts
import { createRequire } from "node:module";
import { parentPort } from "node:worker_threads";
var port = parentPort;
var text = (e) => String(e?.message ?? e);
var ort;
var session;
var last = Promise.resolve();
port.on("message", (m) => {
  last = last.then(async () => {
    if (m.type === "init") {
      try {
        ort = createRequire(import.meta.url)(m.ort);
        session = await ort.InferenceSession.create(m.model, m.options);
        port.postMessage({ type: "ready" });
      } catch (e) {
        port.postMessage({ type: "init-error", error: text(e) });
      }
      return;
    }
    if (m.type === "release") {
      await session?.release?.().catch(() => void 0);
      port.close();
      return;
    }
    try {
      const feeds = Object.fromEntries(Object.entries(m.feeds).map(([k, [type, data2, dims]]) => [k, new ort.Tensor(type, data2, dims)]));
      const out = (await session.run(feeds)).logits;
      const data = Float32Array.from(out.data);
      port.postMessage({ type: "out", id: m.id, data, dims: [...out.dims] }, [data.buffer]);
    } catch (e) {
      port.postMessage({ type: "error", id: m.id, error: text(e) });
    }
  });
});

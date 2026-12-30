// 接口强制 gzip 并删字典压缩头
let h = $request.headers || {};
for (const k of Object.keys(h)) {
  const lk = k.toLowerCase();
  if (lk === "available-dictionary" || lk === "x-zstd") delete h[k];
}
h["Accept-Encoding"] = "gzip";
$done({headers: h});

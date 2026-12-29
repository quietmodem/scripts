// 来源：Creolophus/toMeMyXMen Scripts/duoer/energy.js（移植：quietmodem），自托管
// Quantumult X · script-request-body
// [rewrite_local]
// ^https://ios-api-2\.duolingo\.cn/2023-05-23/batch/?(?:\?.*)?$ url script-request-body energy.js
// [mitm]
// hostname = ios-api-2.duolingo.cn

function rewriteBatch(request) {
  const batchURL = /^https?:\/\/(ios-api-[a-z0-9-]+|api\d+)\.duolingo\.c(n|om)\/2023-05-23\/batch\/?(?:\?.*)?$/i;
  const energyPath = /^\/2023-05-23\/users\/[^/?#]+\/remove-energy\/?(?:\?.*)?$/;
  if (request.method !== "POST" || !batchURL.test(request.url)) return {};

  const batch = JSON.parse(request.body);
  if (!batch || !Array.isArray(batch.requests)) return {};

  let changed = false;
  for (const item of batch.requests) {
    if (!item || item.method !== "PUT" || typeof item.url !== "string") continue;
    if (!energyPath.test(item.url)) continue;

    // batch 中的 body 是 JSON 字符串，写回时保留原来的类型。
    const encoded = typeof item.body === "string";
    let data;
    try {
      data = encoded ? JSON.parse(item.body) : item.body;
    } catch (_) {
      continue;
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) continue;
    if (!("expectedTotalEnergy" in data) || !("changeInEnergy" in data)) continue;
    if (data.expectedTotalEnergy === 25 && data.changeInEnergy === 0) continue;

    data.expectedTotalEnergy = 25;
    data.changeInEnergy = 0;
    if (encoded) item.body = JSON.stringify(data);
    changed = true;
  }
  return changed ? { body: JSON.stringify(batch) } : {};
}

let result;
try {
  if (typeof $argument !== "undefined" && $argument && ($argument.rm_energy === false || $argument.rm_energy === "false")) {
    $done({});
  } else {
  result = rewriteBatch($request);
    $done(result);
  }
} catch (_) {
  $done({});
}
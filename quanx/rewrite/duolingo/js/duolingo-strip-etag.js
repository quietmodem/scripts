/* Duolingo 请求处理：删 etag 条件头防缓存；fields 分字段请求时追加会员相关字段，
   新版 App 按 fields 请求（如 ?fields=experimentsForAppVersion），不追加则响应无会员字段、注入无从下手 */
const headers = Object.assign({}, ($request && $request.headers) || {});
Object.keys(headers).forEach(k => {
    if (/^(if-none-match|if-modified-since|etag)$/i.test(k)) delete headers[k];
});
let url = ($request && $request.url) || '';
const extra = ['subscriberLevel','shopItems','energyConfig','hasPlus','subscriptionConfigs','subscriptionTenure','trackingProperties'];
const m = url.match(/([?&])fields=([^&#]*)/);
if (m) {
    let cur = [];
    try { cur = decodeURIComponent(m[2]).split(',').filter(Boolean); } catch (e) { cur = m[2].split(',').filter(Boolean); }
    extra.forEach(f => { if (cur.indexOf(f) === -1) cur.push(f); });
    url = url.replace(/([?&])fields=[^&#]*/, '$1fields=' + cur.join(','));
}
const path = url.replace(/^https?:\/\/[^\/]+/i, '');
$done({ url, path, headers });

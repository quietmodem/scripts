/* Duolingo 请求头处理：删 etag 条件头，防 batch 走缓存放行导致注入不执行 */
const headers = Object.assign({}, ($request && $request.headers) || {});
Object.keys(headers).forEach(k => {
    if (/^(if-none-match|if-modified-since|etag)$/i.test(k)) delete headers[k];
});
$done({ headers });

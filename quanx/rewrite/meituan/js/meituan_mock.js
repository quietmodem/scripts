// 美团去广告 mock（移植自 TomCatXue/MyCookieCenter，作者：nono, TomCatXue）
const url=$request.url;
let body="{}";
if (/^https?:\/\/feedguess\.meituan\.com\/lycoris\/scene\/(?:gwc_feed1_2265|personalcenter_2154)(?:\?|$)/i.test(url)) body = `{"code":0,"data":[],"bottom":true,"serverInfo":{},"ext":{"forbidByExp":true}}`;
if (/^https?:\/\/mop\.meituan\.com\/api\/entryModule\/startupPicture/i.test(url)) body = `{"status":1,"resourcesMap":{"startupPicArea":[]},"resource":{"startupPicArea":[]},"data":{"resourcesMap":{"startupPicArea":[]},"resource":{"startupPicArea":[]},"moduleExtMap":{"startupPicArea":{"dayShowTime":"1","imgShowInterval":"7200"},"globalFlag":{},"resourceTracking":{}}}}`;
if (/^https?:\/\/mop\.meituan\.com\/mop\/entry\/shoppingCartEntry/i.test(url)) body = `{"status":1,"jsonResult":"{}","msg":null,"resourcesMap":{"topBannerArea":[]},"moduleExtMap":{"globalFlag":{},"resourceTracking":{}},"data":null}`;
if (/^https?:\/\/apimobile\.meituan\.com\/group\/v1\/deal\/searchpage\/defaultword/i.test(url)) body = `{"searchIntroduceResponse":{"defaultWordRes":{"defaultWordItems":[],"interval":4000.0,"firstInterval":2000.0},"HotWordInfos":[],"globalId":""}}`;
if (/^https:\/\/bike\.meituan\.com\/api\/v3\/recommend\/home\/v3(?:\?|$)/i.test(url)) body = `{"code":0,"message":null,"resultCode":0,"data":{"marketingSale":null,"adsHomeBannerS":[],"adsHomeBannerAd":[],"adsHomeBannerPremium":[],"adsHomeBannerDaily":[]}}`;
if (/^https:\/\/bike\.meituan\.com\/api\/ads-hermes\/dataflow\/ack(?:\?|$)/i.test(url)) body = `{"code":0,"message":"success","data":{}}`;
$done({status:"HTTP/1.1 200 OK",headers:{"Content-Type":"application/json"},body});

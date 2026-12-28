// 贴吧 Lite JSON 清理（移植自 nekosayax/TiebaLite 的 jq 规则）
const url = $request.url;
let obj;
try { obj = JSON.parse($response.body); } catch (e) { $done({}); }
let ch = false;
const clearGoods = (app) => {
  if (Array.isArray(app)) for (const it of app) {
    if (it && Array.isArray(it.goods_info) && it.goods_info.length) { it.goods_info = []; ch = true; }
  }
};
const dropAla = (list) => Array.isArray(list) ? list.filter((t) => !t || t.ala_info == null) : list;

try {
  if (/\/c\/f\/ad\/getSplashAd/.test(url)) {
    if (obj.error_code === 0) { obj.error_code = 2230209; if ("data" in obj) obj.data = null; ch = true; }
  } else if (/\/tiebaads\/commonbatch/.test(url)) {
    if (obj.error_code === 0 && obj.res && Array.isArray(obj.res.ad) && obj.res.ad.length) { obj.res.ad = []; ch = true; }
  } else if (/\/c\/f\/pb\/picpage/.test(url)) {
    if (Array.isArray(obj.recom_live_list) && obj.recom_live_list.length) { obj.recom_live_list = []; ch = true; }
  } else if (/\/c\/f\/frs\/page/.test(url)) {
    if (Array.isArray(obj.live_fuse_forum) && obj.live_fuse_forum.length) { obj.live_fuse_forum = []; ch = true; }
    if (obj.activityhead && obj.activityhead.is_ad) { obj.activityhead = {}; ch = true; }
    if (Array.isArray(obj.thread_list) && obj.thread_list.length) {
      const kept = dropAla(obj.thread_list);
      if (kept.length !== obj.thread_list.length) { obj.thread_list = kept; ch = true; }
    }
    if (obj.forum && obj.forum.banner_list) clearGoods(obj.forum.banner_list.app);
  } else if (/\/c\/f\/frs\/threadlist/.test(url)) {
    if (obj.banner_list) clearGoods(obj.banner_list.app);
  } else if (/\/c\/f\/pb\/page/.test(url)) {
    if (obj.recom_ala_info && obj.recom_ala_info.live_id) { obj.recom_ala_info = null; ch = true; }
    if (Array.isArray(obj.post_list)) for (const post of obj.post_list) {
      if (post && post.outer_item) { post.outer_item = null; ch = true; }
    }
    if (obj.banner_list) {
      clearGoods(obj.banner_list.app);
      const pb = obj.banner_list.pb_banner_ad;
      if (pb && Array.isArray(pb.goods_info) && pb.goods_info.length) { pb.goods_info = []; ch = true; }
    }
  } else if (/\/c\/f\/excellent\/personalized/.test(url)) {
    if (obj.banner_list) clearGoods(obj.banner_list.app);
    if (Array.isArray(obj.thread_list) && obj.thread_list.length) {
      const kept = dropAla(obj.thread_list);
      if (kept.length !== obj.thread_list.length) { obj.thread_list = kept; ch = true; }
    }
    if (obj.live_answer) { obj.live_answer = null; ch = true; }
  } else if (/\/c\/f\/frs\/generalTabList/.test(url)) {
    clearGoods(obj.app_list);
  }
} catch (e) { $done({}); }

$done(ch ? { body: JSON.stringify(obj) } : {});

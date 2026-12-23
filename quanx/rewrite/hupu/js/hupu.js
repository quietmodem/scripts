// 虎扑界面净化（移植自 Masamisuki/Tool 虎扑去广告·纯净版，作者 LHC）
// 开屏不在这里处理，插件里用 mock 秒过
const args = { rm_popup: 1, rm_feed: 1, rm_topic: 1, rm_mine: 1, rm_news: 1, rm_match: 1, rm_home: 1, rm_search: 1 };
try {
  const a = typeof $argument === "object" && $argument ? $argument : {};
  for (const k in args) if (k in a) args[k] = a[k] === true || a[k] === "true" || a[k] === 1 ? 1 : 0;
} catch (e) {}

const url = $request.url;
let obj;
try { obj = JSON.parse($response.body); } catch (e) { $done({}); }
let ch = false;
const set = (o, k, v) => { if (o && typeof o === "object" && JSON.stringify(o[k]) !== JSON.stringify(v)) { o[k] = v; ch = true; } };

try {
  if (/\/reward-free-ad\/popup/.test(url) && args.rm_popup) {
    if (obj.data) { set(obj.data, "showPopup", false); set(obj.data, "adpid", 0); set(obj.data, "hours", 0); }
  } else if (/\/bbsallapi\/recommend\/v2\/getRecommendList/.test(url) && args.rm_feed) {
    const r = obj.result || {};
    set(r, "ad_flow", []);
    if (r.ad_poster) set(r.ad_poster, "is_ad", 0);
    if (r.ad_inside_pop) set(r.ad_inside_pop, "is_ad", 0);
  } else if (/\/topics\/getTopicThreads/.test(url) && args.rm_feed) {
    if (obj.data) set(obj.data, "ad_flow", null);
  } else if (/\/topics\/[0-9]+(\?|$)/.test(url) && args.rm_topic) {
    if (obj.data) { set(obj.data, "topicResources", []); set(obj.data, "operatingBanner", null); }
    set(obj, "operatingBanner", null);
  } else if (/fairy\.mobileapi\.hupu\.com\/gallery\/getmod2/.test(url) && args.rm_mine) {
    const d = obj.data || {};
    if (d.game_mod) set(d.game_mod, "game_list", []);
    if (d.mang_mod) set(d.mang_mod, "expert_list", []);
    if (d.zaowu_mod) set(d.zaowu_mod, "play_list", []);
  } else if (/\/bbsallapi\/lego\/data/.test(url) && args.rm_mine) {
    if (obj.data && Array.isArray(obj.data.cards)) {
      const kept = obj.data.cards.filter((c) => !c || !["advertisement", "multiIcon", "subscribe"].includes(c.code));
      if (kept.length !== obj.data.cards.length) { obj.data.cards = kept; ch = true; }
    }
  } else if (/\/bplcommentapi\/bpl\/user\/score\/userspace\/score\/v2\/detail/.test(url) && args.rm_mine) {
    if (obj.data && "subscribeModuleList" in obj.data) { delete obj.data.subscribeModuleList; ch = true; }
  } else if (/\/basketballapi\/news\/(recommendNewsCommonList|newsCommonList)/.test(url) && args.rm_news) {
    const items = obj.result && obj.result.newsCommonItems;
    if (Array.isArray(items)) {
      const kept = items.filter((it) => {
        const d = (it && it.data) || {};
        const desc = (d.newsDescribeInfo && d.newsDescribeInfo.describeInfo) || "";
        return desc !== "AI工坊" && !(d.linkUrl || "").includes("activity-static.hupu.com/shaper") && !(d.newsContentLabel || "").includes("drj_aigame_id");
      });
      if (kept.length !== items.length) { obj.result.newsCommonItems = kept; ch = true; }
    }
  } else if (/\/buffer\/hotList/.test(url) && args.rm_news) {
    const items = obj.result && obj.result.data;
    if (Array.isArray(items)) {
      const kept = items.filter((it) => {
        if (!it) return false;
        const t = it.type, dt = it.data && it.data.type, xid = String(it.xid || "");
        return t !== "aigameforge" && dt !== "aigameforge" && !xid.startsWith("aigameforge");
      });
      if (kept.length !== items.length) { obj.result.data = kept; ch = true; }
    }
  } else if (/\/matchallapi\/liveTabList/.test(url) && args.rm_match) {
    const r = obj.result || {};
    if (Array.isArray(r.categoryList)) {
      const bad = (id) => ["live_lottery", "live_insight", "live_odds", "live_game"].includes(id) || String(id || "").startsWith("live_custom_");
      const kept = r.categoryList.filter((c) => c && !bad(c.categoryId));
      if (kept.length !== r.categoryList.length) { r.categoryList = kept; ch = true; }
      if (bad(r.defaultCategoryId)) { r.defaultCategoryId = kept.length ? kept[0].categoryId : null; ch = true; }
    }
  } else if (/\/bplbffapi\/device\/v1\/nav\/content/.test(url) && args.rm_home) {
    const comps = obj.result && obj.result.components;
    if (Array.isArray(comps)) {
      for (const c of comps) {
        if (!c || !c.data) continue;
        if (c.code === "match" && Array.isArray(c.data.eventInfo)) {
          const kept = c.data.eventInfo.filter((e) => !/shaper|activity-static/.test((e && e.jumpLink) || ""));
          if (kept.length !== c.data.eventInfo.length) { c.data.eventInfo = kept; ch = true; }
        } else if (c.code === "prominentSlot" && Array.isArray(c.data.configs)) {
          const drop = ["电竞工坊", "冠军经理", "足球游戏", "AI工坊", "NBA游戏"];
          const rank = (t) => (t === "赛程" ? 0 : t === "主队" ? 1 : t === "数据" || t === "积分榜" ? 2 : 10);
          const kept = c.data.configs.filter((x) => x && !drop.includes(x.title));
          const sorted = kept.slice().sort((a, b) => rank(a.title) - rank(b.title));
          if (JSON.stringify(sorted) !== JSON.stringify(c.data.configs)) { c.data.configs = sorted; ch = true; }
        }
      }
    }
  } else if (/\/search\/v2\/hintkeylist/.test(url) && args.rm_search) {
    if (obj.result) { set(obj.result, "list", []); set(obj.result, "banner", null); }
  } else if (/\/bbsrankapi\/bff\/v1\/rating\/list/.test(url) && args.rm_search) {
    if (obj.data) set(obj.data, "ratingItems", []);
  }
} catch (e) { $done({}); }

$done(ch ? { body: JSON.stringify(obj) } : {});

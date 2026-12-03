/* H1G store ratings widget. Supply approved current snapshots only. */
(function () {
  "use strict";
  function node(tag, text) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function render(root, wiki, steam, ios) {
    if (!document.getElementById("h1g-ratings-card-css")) {
      const style = node("style");
      style.id = "h1g-ratings-card-css";
      style.textContent = `.h1g-store-ratings .h1g-rating-section{flex:1 1 260px;min-width:0;border:1px solid #aab6c5;border-radius:9px;padding:14px;overflow:hidden;box-sizing:border-box}.h1g-rating-section h3.h1g-rating-heading{margin:-14px -14px 14px;padding:10px 14px;color:white;background:#192d40;font-size:16px;border:0}.h1g-rating-section.h1g-rating-ios h3.h1g-rating-heading{background:#1765c1}.h1g-rating-section p.h1g-rating-value{font-size:32px;font-weight:700;line-height:1.3;margin:8px 0}.h1g-rating-meter{height:10px;border-radius:8px;overflow:hidden;background:#b95050;margin:10px 0}.h1g-rating-meter span{display:block;height:100%;background:#2785c4}.h1g-rating-stars{position:relative;display:inline-block;font-size:25px;line-height:1.3;letter-spacing:3px;color:#999;white-space:nowrap}.h1g-rating-stars span{position:absolute;left:0;top:0;overflow:hidden;color:#d99a16;white-space:nowrap}.h1g-rating-section .h1g-rating-count{font-weight:600;margin:10px 0}.h1g-rating-section .h1g-rating-related{margin:12px 0 0}.h1g-rating-related a{display:block;border:1px solid #8da9c5;border-radius:6px;padding:9px 10px;font-weight:600;text-align:center;text-decoration:none}.h1g-rating-related a:hover{text-decoration:underline}.h1g-rating-section .h1g-rating-source{font-size:12px;opacity:.8;margin:6px 0}.h1g-rating-section .h1g-rating-official{font-size:13px;margin:8px 0}.h1g-rating-section small{display:block;font-size:12px}`;
      document.head.append(style);
    }
    root.replaceChildren();
    for (const [name, snapshot, isSteam] of [["Steam", steam, true], ["App Store（日本）", ios, false]]) {
      if (!snapshot || !snapshot.games || !Object.prototype.hasOwnProperty.call(snapshot.games, wiki)) continue;
      for (const item of snapshot.games[wiki]) {
        const section = node("section");
        section.className = "h1g-rating-section " + (isSteam ? "h1g-rating-steam" : "h1g-rating-ios");
        const heading = node("h3", name); heading.className = "h1g-rating-heading"; section.append(heading);
        const count = item.count;
        const value = isSteam ? item.positive_percent : item.rating;
        const valid = typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= (isSteam ? 100 : 5);
        section.append(node("p", count === 0 ? "評価なし" : valid ? (isSteam ? value.toFixed(1) + "% 好評" : value.toFixed(2) + " / 5") : "評価情報なし"));
        section.lastChild.className = "h1g-rating-value";
        if (valid && count > 0) {
          const meter = node("div");
          meter.className = isSteam ? "h1g-rating-meter" : "h1g-rating-stars";
          meter.setAttribute("aria-hidden", "true");
          if (!isSteam) meter.textContent = "★★★★★";
          const fill = node("span", isSteam ? "" : "★★★★★");
          fill.style.width = (isSteam ? value : value * 20) + "%";
          meter.append(fill); section.append(meter);
        }
        if (Number.isInteger(count) && count >= 0) { const p = node("p", "評価件数：" + count.toLocaleString("ja-JP")); p.className = "h1g-rating-count"; section.append(p); }
        if (isSteam && count > 0 && item.label) section.append(node("p", item.label));
        const observed = item.observed_at || snapshot.updated_at;
        if (observed) {
          const dt = new Date(observed);
          section.append(node("small", "取得日時：" + (Number.isNaN(dt.getTime()) ? observed : dt.toLocaleString("ja-JP", {timeZone:"Asia/Tokyo"})) + "（日本時間）"));
        }
        if (item.status === "last_known") section.append(node("p", "最終取得時点の評価です。"));
        section.append(node("p", isSteam ? "出典：Steam（全言語・全レビュー）" : "出典：App Store（日本）"));
        section.lastChild.className = "h1g-rating-source";
        if (Number.isSafeInteger(item.appid) && item.appid > 0) {
          const link = node("a", "公式ストアで確認");
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.href = isSteam ? "https://store.steampowered.com/app/" + item.appid + "/" : "https://apps.apple.com/jp/app/id" + item.appid;
          section.append(node("p"));
          section.lastChild.className = "h1g-rating-official";
          section.lastChild.append(link);
        }
        if (/^[a-zA-Z0-9_-]+$/.test(wiki)) {
          const page = isSteam ? "Steam版のプレイヤー人口・推移" : "iOSセルラン・推移";
          const related = node("a", page);
          related.href = "https://h1g.jp/" + encodeURIComponent(wiki) + "/" + encodeURIComponent(page);
          const paragraph = node("p");
          paragraph.className = "h1g-rating-related";
          paragraph.append(related);
          section.append(paragraph);
        }
        root.append(section);
      }
    }
    if (!root.childNodes.length) root.append(node("p", "現在表示できるストア評価はありません。"));
  }
  async function mount(root, wiki, sources) {
    root.textContent = "評価情報を読み込み中…";
    const load = async (url) => {
      if (!url) return null;
      const response = await fetch(url, {credentials:"omit", cache:"no-cache"});
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (!data || !data.games || typeof data.games !== "object") throw new Error("Invalid ratings data");
      return data;
    };
    const results = await Promise.allSettled([load(sources.steam), load(sources.ios)]);
    render(root, wiki, ...results.map(r => r.status === "fulfilled" ? r.value : null));
    if (results.some(r => r.status === "rejected")) root.append(node("p", "一部の評価情報を取得できませんでした。"));
  }
  function mountDefault(root, wiki) {
    const base = "https://h1g-company.github.io/h1g-steam-reviews/data/";
    return mount(root, wiki, {steam:base+"steam.json", ios:base+"ios.json"});
  }
  window.H1GStoreRatings = {render, mount, mountDefault};
})();

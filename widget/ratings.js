/* H1G store ratings widget. Supply approved current snapshots only. */
(function () {
  "use strict";
  function node(tag, text) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function render(root, wiki, steam, ios) {
    root.replaceChildren();
    for (const [name, snapshot, isSteam] of [["Steam", steam, true], ["App Store（日本）", ios, false]]) {
      if (!snapshot || !snapshot.games || !Object.prototype.hasOwnProperty.call(snapshot.games, wiki)) continue;
      for (const item of snapshot.games[wiki]) {
        const section = node("section");
        section.className = "h1g-rating-section";
        section.append(node("h3", name));
        const count = item.count;
        const value = isSteam ? item.positive_percent : item.rating;
        const valid = typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= (isSteam ? 100 : 5);
        section.append(node("p", count === 0 ? "評価なし" : valid ? (isSteam ? value.toFixed(1) + "% 好評" : value.toFixed(2) + " / 5") : "評価情報なし"));
        if (Number.isInteger(count) && count >= 0) section.append(node("p", "評価件数：" + count.toLocaleString("ja-JP")));
        if (isSteam && count > 0 && item.label) section.append(node("p", item.label));
        const observed = item.observed_at || snapshot.updated_at;
        if (observed) {
          const dt = new Date(observed);
          section.append(node("small", "取得日時：" + (Number.isNaN(dt.getTime()) ? observed : dt.toLocaleString("ja-JP", {timeZone:"Asia/Tokyo"})) + "（日本時間）"));
        }
        if (item.status === "last_known") section.append(node("p", "最終取得時点の評価です。"));
        section.append(node("p", isSteam ? "出典：Steam（全言語・全レビュー）" : "出典：App Store（日本）"));
        if (Number.isSafeInteger(item.appid) && item.appid > 0) {
          const link = node("a", "公式ストアで確認");
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.href = isSteam ? "https://store.steampowered.com/app/" + item.appid + "/" : "https://apps.apple.com/jp/app/id" + item.appid;
          section.append(node("p"));
          section.lastChild.append(link);
        }
        if (/^[a-zA-Z0-9_-]+$/.test(wiki)) {
          const page = isSteam ? "Steam版のプレイヤー人口・推移" : "iOSセルラン・推移";
          const related = node("a", page);
          related.href = "https://h1g.jp/" + encodeURIComponent(wiki) + "/" + encodeURIComponent(page);
          const paragraph = node("p");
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

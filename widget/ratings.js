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
        if (snapshot.updated_at) section.append(node("small", "取得日時：" + snapshot.updated_at));
        if (Number.isSafeInteger(item.appid) && item.appid > 0) {
          const link = node("a", "公式ストアで確認");
          link.href = isSteam ? "https://store.steampowered.com/app/" + item.appid + "/" : "https://apps.apple.com/jp/app/id" + item.appid;
          section.append(node("p"));
          section.lastChild.append(link);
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
  window.H1GStoreRatings = {render, mount};
})();

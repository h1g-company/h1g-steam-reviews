(function(){
"use strict";
const LINK_TO_REVIEW_PAGE = false;
const base="https://h1g-company.github.io/h1g-steam-reviews/data/";
function render(root,snapshot,platform,minimum=100,sort="rating",metadata={},limit=100){
 const steam=platform==="steam", key=steam?"positive_percent":"rating";
 const rows=Object.entries(snapshot.games||{}).flatMap(([wiki,items])=>items.map(item=>({...item,wiki}))).filter(x=>Number.isFinite(x[key])&&x[key]>=0&&x[key]<=(steam?100:5)&&Number.isInteger(x.count)&&x.count>=minimum&&x.count>0&&/^[a-zA-Z0-9_-]+$/.test(x.wiki));
 rows.sort((a,b)=>sort==="count"?b.count-a.count||b[key]-a[key]:b[key]-a[key]||b.count-a.count||a.wiki.localeCompare(b.wiki));
 const table=document.createElement("table");table.className="wikitable h1g-rating-ranking-table";table.style.width="100%";
 const head=table.createTHead().insertRow();
 for(const label of ["順位","ゲーム","評価","評価件数"]){const th=document.createElement("th");th.textContent=label;head.append(th);}
 const body=table.createTBody();
 rows.slice(0,limit).forEach((x,i)=>{const tr=body.insertRow();const rank=tr.insertCell();rank.style.cssText="text-align:center;vertical-align:middle;width:48px";const badge=document.createElement("span");badge.textContent=i+1;badge.style.cssText="display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:30px;border-radius:50%;font-weight:bold";if(i<3){badge.style.background=["#f4d36b","#dce1e7","#dca77c"][i];badge.style.color="#29231c";}rank.append(badge);const a=document.createElement("a");a.href="https://h1g.jp/"+encodeURIComponent(x.wiki)+"/"+(LINK_TO_REVIEW_PAGE?encodeURIComponent("評価・評判・レビュー"):"");const m=Object.prototype.hasOwnProperty.call(metadata,x.wiki)?metadata[x.wiki]:{};a.textContent=m.title||x.title||x.wiki;const cell=tr.insertCell();const game=document.createElement("div");game.style.cssText="display:flex;align-items:center;gap:8px";if(typeof m.image==="string"&&m.image.startsWith("https://da9v1g7imu10q.cloudfront.net/images/")){const img=document.createElement("img");img.src=m.image;img.alt="";img.loading="lazy";img.width=48;img.height=48;img.style.objectFit="contain";img.onerror=()=>img.remove();game.append(img);}game.append(a);cell.append(game);const score=tr.insertCell();score.textContent=x[key].toFixed(2)+(steam?"%":" / 5");score.style.cssText="text-align:right;white-space:nowrap;font-weight:bold;vertical-align:middle";const count=tr.insertCell();count.textContent=x.count.toLocaleString("ja-JP");count.style.cssText="text-align:right;white-space:nowrap;vertical-align:middle";});
 root.replaceChildren(table);
 if(rows.length>limit){const more=document.createElement("button");more.type="button";more.textContent="もっと見る（残り"+(rows.length-limit).toLocaleString("ja-JP")+"件）";more.style.cssText="display:block;margin:12px auto;padding:8px 24px;border:1px solid #aaa;border-radius:6px;background:transparent;color:inherit;cursor:pointer";more.onclick=()=>render(root,snapshot,platform,minimum,sort,metadata,limit+100);root.append(more);}
}
async function mount(root,platform){
 if(!["steam","ios"].includes(platform))return;
 root.textContent="読み込み中…";
 try{
 const r=await fetch(base+platform+".json");if(!r.ok)throw Error(r.status);const data=await r.json();
 const metadata=await fetch("https://h1g-company.github.io/h1g-steam-players/wiki-metadata.json").then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).catch(()=>({}));
 const controls=document.createElement("div"), table=document.createElement("div"), note=document.createElement("p");
 note.textContent="取得日時："+new Date(data.updated_at).toLocaleString("ja-JP",{timeZone:"Asia/Tokyo"})+"（日本時間）";
 const select=document.createElement("select");select.setAttribute("aria-label","最低評価件数");
 for(const n of [0,10,100,1000,10000]){const o=document.createElement("option");o.value=n;o.textContent=n===0?"指定なし":n.toLocaleString()+"件以上";select.append(o);}select.value="100";
 const order=document.createElement("select");order.setAttribute("aria-label","並び順");
 for(const [v,t] of [["rating","評価順"],["count","評価件数順"]]){const o=document.createElement("option");o.value=v;o.textContent=t;order.append(o);}
 controls.append("最低評価件数：",select," 並び順：",order);root.replaceChildren(note,controls,table);
 const draw=()=>render(table,data,platform,Number(select.value),order.value,metadata);select.onchange=order.onchange=draw;draw();
 }catch(e){root.textContent="評価ランキングを取得できませんでした。";}
}
window.H1GRatingsRanking={render,mount};
})();
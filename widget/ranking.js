(function(){
"use strict";
function render(root,snapshot,platform,minimum=100){
 const steam=platform==="steam", key=steam?"positive_percent":"rating";
 const rows=Object.entries(snapshot.games||{}).flatMap(([wiki,items])=>items.map(item=>({...item,wiki}))).filter(x=>Number.isFinite(x[key])&&x[key]>=0&&x[key]<=(steam?100:5)&&Number.isInteger(x.count)&&x.count>=minimum&&x.count>0&&/^[a-zA-Z0-9_-]+$/.test(x.wiki));
 rows.sort((a,b)=>b[key]-a[key]||b.count-a.count||a.wiki.localeCompare(b.wiki));
 const table=document.createElement("table");table.className="wikitable";
 const head=table.createTHead().insertRow();
 for(const label of ["順位","ゲーム","評価","評価件数"]){const th=document.createElement("th");th.textContent=label;head.append(th);}
 const body=table.createTBody();
 rows.forEach((x,i)=>{const tr=body.insertRow();tr.insertCell().textContent=i+1;const a=document.createElement("a");a.href="https://h1g.jp/"+encodeURIComponent(x.wiki)+"/";a.textContent=x.title||x.wiki;tr.insertCell().append(a);tr.insertCell().textContent=x[key].toFixed(2)+(steam?"%":" / 5");tr.insertCell().textContent=x.count.toLocaleString("ja-JP");});
 root.replaceChildren(table);
}
window.H1GRatingsRanking={render};
})();
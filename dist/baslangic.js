"use strict";
const list=globalThis.TAFSIR_SURAS, $=id=>document.getElementById(id), form=$("home-form"), search=$("home-search"), results=$("home-results");
const stored=k=>{try{return localStorage.getItem("okuma-"+k)}catch{return null}};
const page=v=>Number.isInteger(Number(v))&&Number(v)>0&&Number(v)<=604?Number(v):0;
const norm=s=>s.trim().toLocaleLowerCase("tr").normalize("NFD").replace(/ı/g,"i").replace(/\p{M}|[’‘']/gu,"");
const escapePage=location.hash.match(/^#sayfa-(\d+)$/);
if(escapePage&&page(escapePage[1]))location.replace("oku.html#sayfa-"+page(escapePage[1]));
if(stored("theme")==="dark")document.documentElement.dataset.theme="dark";
const last=page(stored("page")), mark=page(stored("mark"));
if(last){$("continue").textContent=last+". sayfadan devam et";$("continue").href="oku.html#sayfa-"+last;}
if(mark){$("home-mark").hidden=false;$("home-mark").textContent="İşaretli sayfa: "+mark;$("home-mark").href="oku.html#sayfa-"+mark;}
const mk=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e;};
function draw(){
  const q=norm(search.value), pageQuery=q.match(/^sayfa\s*:?\s*(\d+)\.?$|^(\d+)\.?(?:\s+sayfa)?$/);
  results.replaceChildren();
  if(pageQuery){
    const target=page(pageQuery[1]??pageQuery[2]);
    $("home-status").textContent=target?"Mushaf sayfası bulundu.":"Sayfa numarası 1 ile 604 arasında olmalı.";
    if(target){
      const row=mk("li"), link=mk("a","","library-open");
      link.href="oku.html#sayfa-"+target;
      link.append(mk("span",String(target),"surah-number"),mk("span","Mushaf sayfası","surah-name"),mk("span","Sayfayı aç","surah-action"));
      row.append(link);results.append(row);
    }
    return;
  }
  const suraNumber=q.match(/^sure\s+(\d+)$/);
  const pair=q.match(/^(.+?)[\s:/.]+(\d+)\.?\s*(?:ayet)?$/);
  const name=suraNumber?suraNumber[1]:pair?pair[1].trim():q, n=pair&&!suraNumber?Number(pair[2]):1;
  const matches=list.filter(s=>(!name||(/^\d+$/.test(name)?s.n===Number(name):norm(s.title).includes(name)))&&n>=1&&n<=s.count);
  $("home-status").textContent=matches.length?(pair&&!suraNumber?matches.length+" ayet bulundu.":matches.length+" sure"):"Eşleşme yok. Sure adını ve ayet numarasını kontrol et.";
  for(const s of matches){
    const row=mk("li"),link=mk("a","","library-open");
    link.href="oku.html#ayet-"+s.n+"-"+n;
    link.append(mk("span",String(s.n).padStart(2,"0"),"surah-number"),mk("span",s.title,"surah-name"),mk("span",pair&&!suraNumber?n+". ayet":s.count+" ayet","surah-action"));
    row.append(link);results.append(row);
  }
}
search.addEventListener("input",draw);
form.addEventListener("submit",e=>{e.preventDefault();if(results.children.length===1)results.querySelector("a").click()});
draw();

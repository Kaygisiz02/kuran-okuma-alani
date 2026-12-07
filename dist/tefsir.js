"use strict";
const surahs=globalThis.TAFSIR_SURAS;
const input=document.getElementById("surah-search");
const results=document.getElementById("surah-results");
const feedback=document.getElementById("surah-count");
const choice=document.getElementById("reading-choice");
const key="okuma-tefsir-sure";
try{document.documentElement.dataset.theme=localStorage.getItem("okuma-theme")==="dark"?"dark":"light"}catch{}
const nrm=s=>s.toLocaleLowerCase("tr").normalize("NFD").replace(/ı/g,"i").replace(/\p{M}/gu,"").replace(/[^\p{L}\p{N}]+/gu,"");
function getSaved(){try{return Number(localStorage.getItem(key))}catch{return 0}}
function setSaved(n){try{localStorage.setItem(key,String(n))}catch{}}
function make(tag,txt,cls){const node=document.createElement(tag);if(txt)node.textContent=txt;if(cls)node.className=cls;return node}
function sourceLink(s,label){
  const a=make("a",label,"library-open");a.href="tefsir-oku.html?sure="+s.n;
  a.addEventListener("click",()=>{setSaved(s.n);showResume()});return a;
}
function showResume(){
  const s=surahs.find(item=>item.n===getSaved());
  choice.hidden=!s;choice.replaceChildren();
  if(s)choice.append(make("span","Son açılan sure","meta"),sourceLink(s,"Tefsire devam et: "+s.title));
}
function draw(){
  const q=nrm(input.value);
  const matching=surahs.filter(s=>!q||( /^\d+$/.test(q)?s.n===Number(q):nrm(s.title).includes(q)));
  results.replaceChildren();feedback.textContent=matching.length?matching.length+" sure gösteriliyor.":"Uygun sure bulunamadı.";
  for(const s of matching){
    const row=make("li");
    const link=sourceLink(s,"");
    link.append(make("span",String(s.n).padStart(2,"0"),"surah-number"),make("span",s.title,"surah-name"),make("span","Oku","surah-action"));
    link.setAttribute("aria-label",s.title+" tefsirini aç");
    row.append(link);results.append(row);
  }
}
input.addEventListener("input",draw);
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&results.children.length===1){e.preventDefault();results.querySelector("a")?.click()}});
showResume();draw();

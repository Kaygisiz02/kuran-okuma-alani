const $=id=>document.getElementById(id), all=globalThis.TAFSIR_SURAS;
const query=new URLSearchParams(location.search), fromQuery=Number(query.get("sure"));
const cur=all.find(x=>x.n===fromQuery)||all[0];
const key="okuma-tefsir-sayfa-"+cur.n;
const controls=["page-prev","page-next","zoom-in","zoom-out","zoom-fit","page-index"];
const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
const set=(k,v)=>{try{localStorage.setItem(k,String(v))}catch{}};
if(get("okuma-theme")==="dark")document.documentElement.dataset.theme="dark";
set("okuma-tefsir-sure",cur.n);
const file=new URL("elmalili/"+String(cur.n).padStart(3,"0")+".pdf",location.href).href;
$("source-pdf").href=file;
$("source-edition").href=cur.url;
$("jump-meal").href="oku.html#ayet-"+cur.n+"-1";
$("tafsir-title").textContent=cur.title+" Tefsiri";
document.title=cur.title+" Tefsiri · Kur’an Okuma Alanı";
for(const s of all){const option=document.createElement("option");option.value=s.n;option.textContent=s.n+". "+s.title;option.selected=s.n===cur.n;$("t-select").append(option)}
$("t-select").onchange=()=>{location.href="tefsir-oku.html?sure="+$("t-select").value};
let pdf=null,index=1,zoom=1,renderTask=null,lastRun=0;
const pane=$("pdf-viewport"),canvas=$("pdf-page");
const update=()=>{
 for(const id of controls)$(id).disabled=false;
 $("page-index").max=pdf.numPages;$("page-index").value=index;$("page-total").textContent="/ "+pdf.numPages;
 $("page-prev").disabled=index<=1;$("page-next").disabled=index>=pdf.numPages;
 $("zoom-out").disabled=zoom<=1;$("zoom-in").disabled=zoom>=2.5;
};
function showError(error){
 console.error(error);$("pdf-status").textContent="Sayfa bu okuyucuda görüntülenemedi. Aşağıdaki PDF bağlantısından aynı dosyayı açabilirsin.";
}
async function render(){
 if(!pdf)return;
 const token=++lastRun;
 if(renderTask){renderTask.cancel();try{await renderTask.promise}catch{}}
 if(token!==lastRun)return;
 update();$("pdf-status").textContent="Sayfa "+index+" / "+pdf.numPages;
 try{
  const page=await pdf.getPage(index);
  if(token!==lastRun)return;
  const base=page.getViewport({scale:1});
  const fit=Math.max(120,pane.clientWidth-4)/base.width;
  const viewport=page.getViewport({scale:fit*zoom});
  const pixel=Math.min(window.devicePixelRatio||1,2,Math.sqrt(14000000/(viewport.width*viewport.height)));
  canvas.width=Math.round(viewport.width*pixel);canvas.height=Math.round(viewport.height*pixel);
  canvas.style.width=Math.round(viewport.width)+"px";canvas.style.height=Math.round(viewport.height)+"px";
  const context=canvas.getContext("2d",{alpha:false});
  renderTask=page.render({canvasContext:context,viewport,transform:pixel===1?null:[pixel,0,0,pixel,0,0]});
  await renderTask.promise;
  if(token!==lastRun)return;
  canvas.setAttribute("aria-label",cur.title+" Tefsiri, sayfa "+index);
  set(key,index);
 }catch(e){if(e?.name!=="RenderingCancelledException"&&token===lastRun)showError(e);}
}
function go(n){if(!pdf||!Number.isInteger(n))return;const to=Math.min(Math.max(n,1),pdf.numPages);if(index===to){update();return;}index=to;pane.scrollLeft=0;render();}
$("page-prev").onclick=()=>go(index-1);$("page-next").onclick=()=>go(index+1);
$("page-form").onsubmit=e=>{e.preventDefault();go(Number($("page-index").value));};
$("page-index").onchange=()=>go(Number($("page-index").value));
$("zoom-in").onclick=()=>{zoom=Math.min(zoom+.25,2.5);render()};
$("zoom-out").onclick=()=>{zoom=Math.max(zoom-.25,1);render()};
$("zoom-fit").onclick=()=>{zoom=1;pane.scrollLeft=0;render()};
window.addEventListener("keydown",e=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.ctrlKey||e.altKey||e.metaKey)return;if(e.key==="ArrowLeft")go(index-1);if(e.key==="ArrowRight")go(index+1)});
let raf;
window.addEventListener("resize",()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(render)},{passive:true});
try{
 const lib=await import("./pdfjs/pdf.mjs");
 lib.GlobalWorkerOptions.workerSrc=new URL("./pdfjs/pdf.worker.mjs",import.meta.url).href;
 pdf=await lib.getDocument({url:file,cMapUrl:new URL("./pdfjs/cmaps/",import.meta.url).href,cMapPacked:true,standardFontDataUrl:new URL("./pdfjs/standard_fonts/",import.meta.url).href,isEvalSupported:false,enableXfa:false,useWasm:false}).promise;
 const preferred=Number(query.get("sayfa")||get(key));
 index=Math.min(pdf.numPages,Math.max(1,Number.isInteger(preferred)?preferred:1));
 await render();
}catch(e){showError(e)}

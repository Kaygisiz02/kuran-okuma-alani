"use strict";
const data=globalThis.READER_DATA, pages=data.pages;
const guide=globalThis.READING_GUIDE;
const el=id=>document.getElementById(id);
const save=(k,v)=>{try{localStorage.setItem("okuma-"+k,String(v))}catch{}};
const read=k=>{try{return localStorage.getItem("okuma-"+k)}catch{return null}};
const mk=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const panels=el("panel"), body=el("panelBody");
let current=0, prior=null, pointer=null, arabic=null, arabicRequest=null;
let view=["tr","ar","both"].includes(read("mode"))?read("mode"):"tr";

async function loadArabic(){
 if(arabic)return arabic;
 if(!arabicRequest)arabicRequest=fetch("arabic-uthmani.txt").then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(source=>{
  const verses=new Map();
  for(const line of source.split(/\r?\n/)){const m=line.match(/^(\d+)\|(\d+)\|(.+)$/u);if(m)verses.set(m[1]+":"+m[2],m[3]);}
  if(verses.size!==6236)throw Error("Arapça metin tamamlanamadı");
  return arabic=verses;
 }).catch(e=>{arabicRequest=null;throw e});
 return arabicRequest;
}
function syncView(){
 el("leaf").dataset.mode=view;
 for(const k of ["tr","both","ar"])el("view-"+k).setAttribute("aria-pressed",k===view);
 el("arabic-credit").hidden=view==="tr";
}
let viewCall=0;
async function chooseView(next,refresh=true){
 const call=++viewCall;
 const active=refresh?document.querySelector(".verse.target")?.id:null;
 if(next!=="tr"&&!arabic){
  el("status").textContent="Arapça metin yükleniyor.";
  try{await loadArabic()}catch{el("status").textContent="Arapça metin yüklenemedi. Tekrar dene.";return;}
 }
 if(call!==viewCall)return;
 view=next;save("mode",view);syncView();
 if(refresh){render(current);if(active)el(active)?.classList.add("target")}
}
for(const t of ["tr","both","ar"])el("view-"+t).onclick=()=>chooseView(t);

const count=pages.reduce((n,p)=>n+p.sections.reduce((i,s)=>i+s.verses.length,0),0);
const full=pages.length===604&&count===6236;
const directory=new Map();
for(const [i,page] of pages.entries())for(const sect of page.sections){
  let entry=directory.get(sect.chapter);
  if(!entry){entry={chapter:sect.chapter,title:sect.title,first:i,last:i,firstAyah:sect.verses[0].n,ayahs:new Map()};directory.set(sect.chapter,entry)}
  entry.last=i;
  for(const verse of sect.verses)entry.ayahs.set(verse.n,i);
}
const normalize=s=>s.trim().toLocaleLowerCase("tr").replace(/ı/g,"i").normalize("NFD").replace(/\p{M}/gu,"").replace(/[’'‘]/g,"");
function jump(i,chapter,n){
  clearAudio();
  prior=null;
  panels.close();
  render(i,true);
  if(chapter==null)return;
  const row=el("ayet-"+chapter+"-"+n);
  if(!row)return;
  row.classList.add("target");
  row.focus({preventScroll:true});
  row.scrollIntoView({block:"center"});
  el("status").textContent=directory.get(chapter).title+" "+n+". ayet · Sayfa "+pages[i].page;
}
function coverage(){const last=pages.at(-1).sections.at(-1);return full?"114 sure ve 6.236 ayet":("Hazır: "+pages.length+" mushaf sayfası · "+count+" ayet · Son: "+last.title+" "+last.verses.at(-1).n+". ayet. Çeviri henüz tamamlanmadı.")}
function findPage(n){return pages.findIndex(p=>p.page===Number(n))}
function openPanel(title,make){prior=document.activeElement;el("panelTitle").textContent=title;body.replaceChildren();make();panels.showModal();el("close").focus()}
el("close").onclick=()=>panels.close();panels.addEventListener("close",()=>{prior?.focus();prior=null});
function sourceLink(label,href){const a=mk("a",label,"source-link");a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a}
function refButton(c,n,label){const b=mk("button",label,"pagepick");b.type="button";const i=directory.get(c)?.ayahs.get(n);if(i===undefined)b.disabled=true;else b.onclick=()=>jump(i,c,n);return b}
function openNote(chapter,verse){
  const c=chapter.chapter,n=verse.n,key=c+":"+n;
  const note=guide.notes[key];
  openPanel(chapter.title+" · "+n+". ayet",()=>{
    body.append(mk("h3","Türkçe çeviri"),mk("blockquote",verse.tr,"guide-translation"),mk("h3",note?.title||"Ayet açıklaması"));
    if(note){
      body.append(mk("p",note.meaning),mk("h3","Bağlam ve birlikte okuma"),mk("p",note.context));
      for(const id of note.refs){const [c,n]=id.split(":").map(Number);body.append(refButton(c,n,directory.get(c).title+" · "+n+". ayet"))}
    }else body.append(mk("p",verse.note));
    body.append(mk("p","Bu açıklama bir okuma notudur; çevirinin parçası değildir.","guide-caption"));
    body.append(sourceLink("Arapça ayeti aç","https://quran.com/ar/"+c+"/"+n));
    if(key==="1:7"||key==="2:255")body.append(sourceLink("İleri okuma: Taberî tefsiri (Arapça)","https://quran.com/ar/"+encodeURIComponent(key)+"/tafsirs/ar-tafsir-al-tabari"));
  });
}
el("context").onclick=()=>openPanel("Sayfa rehberi",()=>{
  const page=pages[current];
  body.append(mk("p","Sayfa "+page.page+" · Aşağıdaki başlıklar surenin seçili bölümlerine gider.","guide-caption"));
  for(const s of page.sections){
    const first=s.verses[0].n,last=s.verses.at(-1).n;
    body.append(mk("h3",s.title+" · "+(first===last?first+". ayet":first+"–"+last+". ayetler")),mk("p",data.descriptions[s.chapter]));
    for(const t of guide.outline[s.chapter]){
      const onPage=t.from<=last&&t.to>=first;
      const title=(t.from===t.to?t.from:t.from+"–"+t.to)+". ayet"+(t.from===t.to?"":"ler")+" · "+t.label;
      const button=refButton(s.chapter,onPage?Math.max(t.from,first):t.from,title);
      if(onPage)button.classList.add("on-page");
      body.append(button);
    }
    body.append(sourceLink("Bu sayfanın Arapça metni","https://quran.com/ar/page/"+page.page));
  }
});
el("about").onclick=()=>openPanel("Bu okuma alanı hakkında",()=>{
  body.append(mk("h3","Çeviri nedir?"),mk("p","Bu uygulama 114 sure ve 6.236 numaralı ayeti içerir. Türkçe metin, Hafs rivayetindeki Arapça metinden doğrudan yapay zekâ yardımıyla hazırlanmış bir çeviri taslağıdır. Diyanet veya başka bir hazır Türkçe meal kullanılmadı. Ayetlerin sırası ve eksiksizliği kontrol edildi; anlam ve dil bakımından uzman incelemesi henüz yapılmadı."));
  body.append(mk("h3","Açıklama ile çeviri neden ayrı?"),mk("p","Ayet metni okuma ekranındadır. Açıklama düğmesi olan ayetlerde ayrı bir not açılır. Ayrıntılı notlarda kelime veya ifade, bağlam ve ilgili ayetler gösterilir. Sayfa rehberi her sure için seçili konu başlıklarını verir. Bunlar kapsamlı bir tefsir değildir ve her ayete ayrı açıklama yazıldığı anlamına gelmez."));
  body.append(mk("h3","Nasıl kullanılır?"),mk("p","Önceki/sonraki düğmeleriyle sayfa çevir. Sayfalar menüsünde sure aralığını gör veya “Bakara 255” yazarak ilgili ayeti aç. Sayfa rehberindeki bir konu başlığına dokunarak ilgili ayete gidebilirsin. Arapça kaynak bağlantıları okuma ve not ekranlarında ayrıdır."));
  body.append(sourceLink("Arapça metni aç","https://quran.com/ar/page/1"));
});
// The audio edition numbers verses continuously across suras (1–6236).
const audioBase="https://cdn.islamic.network/quran/audio/128/ar.alafasy/";
const audioRows=pages.flatMap((page,i)=>page.sections.flatMap(s=>s.verses.map(v=>({i,c:s.chapter,n:v.n,title:s.title,id:"ayet-"+s.chapter+"-"+v.n}))));
const audioById=new Map(audioRows.map((row,i)=>[row.id,i]));
const voice=el("tilavet-audio"),player=el("tilavet-panel"),launcher=el("tilavet-open"),playButton=el("tilavet-play"),repeatButton=el("tilavet-repeat"),audioStatus=el("tilavet-status");
let selectedAudio=-1,audioAttempt=0,audioPending=false;
const audioMessage=message=>{audioStatus.textContent=message};
const audioLabel=i=>audioRows[i].title+" · "+audioRows[i].n+". ayet";
function updateAudioButton(){
  playButton.textContent=audioPending?"İptal et":voice.paused?"Oynat":"Duraklat";
}
function paintAudio(center=false){
  const leaf=el("leaf");
  for(const node of leaf.querySelectorAll(".verse.listening")){node.classList.remove("listening");node.removeAttribute("aria-current")}
  const item=audioRows[selectedAudio],node=item?.i===current?el(item.id):null;
  if(node){
    node.classList.add("listening");node.setAttribute("aria-current","true");
    if(center&&!panels.open)node.scrollIntoView({block:"center"});
  }
}
function clearAudio(message){
  ++audioAttempt;audioPending=false;selectedAudio=-1;voice.pause();
  if(voice.hasAttribute("src")){voice.removeAttribute("src");voice.load()}
  paintAudio();
  if(!player.hidden)audioMessage(message||"Bu sayfadan dinlemek için Oynat’a dokun.");
  updateAudioButton();
}
function showAudio(){
  player.hidden=false;launcher.setAttribute("aria-expanded","true");
  document.documentElement.classList.add("tilavet-mode");
}
function pauseAudio(){
  ++audioAttempt;audioPending=false;voice.pause();updateAudioButton();
  if(selectedAudio>=0)audioMessage(audioLabel(selectedAudio)+" · Duraklatıldı");
}
function fallbackAudio(message){
  if(selectedAudio<0)return;
  audioPending=false;updateAudioButton();audioMessage(audioLabel(selectedAudio)+" · "+message);
}
function startAudio(i,{resume=false}={}){
  if(!full||audioRows.length!==6236||audioById.size!==6236||!audioRows[i])return;
  showAudio();
  const attempt=++audioAttempt;
  const changed=selectedAudio!==i;
  selectedAudio=i;
  const item=audioRows[i], src=audioBase+(i+1)+".mp3";
  if(item.i!==current){render(item.i);if(!panels.open)scrollTo(0,0)}
  paintAudio(!resume||changed);
  audioPending=true; audioMessage(audioLabel(i)+" · Yükleniyor");updateAudioButton();
  if(voice.getAttribute("src")!==src||voice.error)voice.src=src;
  else if(!resume||voice.ended){try{voice.currentTime=0}catch{}}
  voice.play().catch(error=>{
    if(attempt!==audioAttempt)return;
    fallbackAudio(error.name==="NotAllowedError"?"Devam etmek için Oynat’a dokun.":"Ses açılamadı. Bağlantını kontrol edip tekrar dene.");
  });
}
voice.addEventListener("playing",()=>{
  if(selectedAudio<0||voice.paused)return;
  audioPending=false;updateAudioButton();audioMessage(audioLabel(selectedAudio)+" · Okunuyor");
});
voice.addEventListener("pause",()=>{
  if(selectedAudio<0||audioPending||!voice.paused||voice.ended||voice.error)return;
  updateAudioButton();audioMessage(audioLabel(selectedAudio)+" · Duraklatıldı");
});
voice.addEventListener("ended",()=>{
  const i=selectedAudio;
  if(i<0||!voice.ended)return;
  if(voice.loop){startAudio(i);return}
  if(audioRows[i+1]?.c===audioRows[i].c){startAudio(i+1);return}
  clearAudio(audioRows[i].title+" · Sure tamamlandı.");
});
voice.addEventListener("error",()=>{
  if(voice.error)fallbackAudio("Ses açılamadı. Bağlantını kontrol edip tekrar dene.");
});
function firstAudioOnPage(){
 const target=document.querySelector(".verse.target");
 return audioById.get(target?.id)??audioById.get(el("leaf").querySelector(".verse")?.id);
}
launcher.onclick=()=>{
  if(!player.hidden){playButton.focus();return}
  startAudio(firstAudioOnPage());
};
playButton.onclick=()=>{
 if(audioPending||!voice.paused){pauseAudio();return}
 startAudio(selectedAudio>=0?selectedAudio:firstAudioOnPage(),{resume:selectedAudio>=0});
};
repeatButton.onclick=()=>{
 voice.loop=!voice.loop;
 repeatButton.setAttribute("aria-pressed",String(voice.loop));
 repeatButton.textContent=voice.loop?"Tekrar açık":"Tekrarla";
};
el("tilavet-close").onclick=()=>{
 clearAudio();player.hidden=true;launcher.setAttribute("aria-expanded","false");
 document.documentElement.classList.remove("tilavet-mode");launcher.focus();
};
window.addEventListener("pagehide",()=>{if(selectedAudio>=0)pauseAudio()});
function render(index,focus=false){if(index<0||index>=pages.length)return;current=index;const p=pages[index],leaf=el("leaf");leaf.replaceChildren();
for(const s of p.sections){let h=mk("div","","heading");h.append(mk(leaf.children.length?"h2":"h1",s.title));if(data.descriptions?.[s.chapter]&&(p.page===1||s.verses[0].n===1))h.append(mk("p",data.descriptions[s.chapter]));leaf.append(h);
if(s.chapter!==1&&s.chapter!==9&&s.verses[0].n===1){
 const b=mk("p","","basmala");b.append(mk("span","Rahmân ve Rahîm olan Allah’ın adıyla.","tr"));
 if(arabic){const ar=mk("span",arabic.get("1:1"),"ar");ar.lang="ar";ar.dir="rtl";b.prepend(ar)}
 leaf.append(b);
}
for(const v of s.verses){const row=mk("div","","verse"),num=mk("span",v.n+".","num");row.id="ayet-"+s.chapter+"-"+v.n;row.tabIndex=-1;num.setAttribute("aria-label",v.n+". ayet");const cell=mk("div","","verse-text");
if(arabic){const ar=mk("p",arabic.get(s.chapter+":"+v.n),"ar");ar.lang="ar";ar.dir="rtl";cell.append(ar)}
cell.append(mk("div",v.tr,"text tr"));row.append(num,cell);const listen=mk("button","Dinle","verse-listen");listen.type="button";listen.setAttribute("aria-label",s.title+" "+v.n+". ayeti dinle");listen.onclick=()=>startAudio(audioById.get(row.id));row.append(listen);if(v.note||guide.notes[s.chapter+":"+v.n]){const b=mk("button","Açıklama","note");b.setAttribute("aria-label",s.title+" "+v.n+". ayet açıklaması");b.onclick=()=>openNote(s,v);row.append(b)}leaf.append(row)}}
el("folio").textContent="Sayfa "+p.page+" / 604";el("coverage").textContent=coverage();el("previous").disabled=index===0;el("next").disabled=index===pages.length-1;syncBookmarks();paintAudio();save("page",p.page);
if(location.hash!=="#sayfa-"+p.page)history.replaceState(null,"","#sayfa-"+p.page);el("status").textContent="Sayfa "+p.page+": "+p.sections.map(s=>s.title).join(", ");if(focus){scrollTo(0,0);leaf.focus({preventScroll:true})}}
function markedPages(){
  const legacy=Number(read("mark"));
  let items=[];
  try{const parsed=JSON.parse(read("marks"));if(Array.isArray(parsed))items=parsed}catch{}
  return [...new Set([legacy,...items].filter(n=>Number.isInteger(n)&&findPage(n)>=0))];
}
function writeMarks(items){
  save("marks",JSON.stringify(items));
  save("mark",items[0]??"");
}
function syncBookmarks(){
  const items=markedPages(),marked=items.includes(pages[current].page);
  el("bookmark").setAttribute("aria-pressed",marked);
  el("bookmark").textContent=marked?"İşaretli":"İşaretle";
}
el("bookmarks").onclick=()=>openPanel("Yer imleri",()=>{
  const list=mk("div");
  body.append(mk("p","İşaretlediğin sayfalar yalnızca bu cihazda tutulur.","guide-caption"),list);
  const draw=()=>{
    list.replaceChildren();
    const items=markedPages();
    if(!items.length)list.append(mk("p","Henüz yer imi yok. Okurken alttaki İşaretle düğmesiyle sayfa ekle."));
    for(const n of items){
      const i=findPage(n),item=mk("div","","bookmark-item");
      const b=mk("button","","pagepick");b.type="button";
      b.append(mk("span","Sayfa "+n),mk("span",pages[i].sections.map(s=>s.title).join(" · "),"picksub"));
      if(i===current)b.setAttribute("aria-current","page");
      b.onclick=()=>jump(i);
      const remove=mk("button","Kaldır");remove.type="button";
      remove.setAttribute("aria-label","Sayfa "+n+" yer imini kaldır");
      remove.onclick=()=>{
        writeMarks(markedPages().filter(p=>p!==n));syncBookmarks();draw();
        (list.querySelector(".pagepick")||el("close")).focus();
        el("status").textContent="Sayfa "+n+" yer imlerinden kaldırıldı";
      };
      item.append(b,remove);list.append(item);
    }
  };
  draw();
});
function turn(delta){const next=current+delta;if(next<0||next>=pages.length)return;clearAudio();render(next,true)}
el("previous").onclick=()=>turn(-1);el("next").onclick=()=>turn(1);el("bookmark").onclick=()=>{const p=pages[current].page,items=markedPages(),same=items.includes(p);writeMarks(same?items.filter(n=>n!==p):[p,...items]);syncBookmarks();el("status").textContent=same?"İşaret kaldırıldı":"Sayfa işaretlendi"};
el("directory").onclick=()=>openPanel("Sureler ve sayfa aralıkları",()=>{
  const label=mk("label","Sure adı, ayet veya sayfa numarası");
  label.htmlFor="filter";
  const input=mk("input");input.id="filter";input.type="search";input.placeholder="Örnek: 42, Bakara 255 veya Nâs";input.setAttribute("enterkeyhint","go");
  const list=mk("div");body.append(label,input,list);
  function add(title,sub,action,active){
    const b=mk("button","","pagepick");
    b.type="button";b.append(mk("span",title),mk("span",sub,"picksub"));
    if(active)b.setAttribute("aria-current","page");
    b.onclick=action;list.append(b);
  }
  const draw=()=>{
    list.replaceChildren();
    const raw=normalize(input.value);
    const pair=raw.match(/^(.+?)[\s:/.]+(\d+)\.?\s*(?:ayet)?$/);
    const pageQuery=raw.match(/^sayfa\s*:?\s*(\d+)\.?$|^(\d+)\.?(?:\s+sayfa)?$/);
    if(pageQuery){
      const idx=findPage(Number(pageQuery[1]??pageQuery[2]));
      if(idx>=0)add("Sayfa "+pages[idx].page,pages[idx].sections.map(s=>s.title).join(" · "),()=>jump(idx),idx===current);
      else list.append(mk("p","Sayfa numarası 1 ile 604 arasında olmalı."));
    }else{
      const q=pair?pair[1].trim():raw;
      const number=pair?Number(pair[2]):null;
      const entries=[...directory.values()].filter(e=>!q||normalize(e.title).includes(q)||q===String(e.chapter));
      const exact=pair?entries.filter(e=>normalize(e.title)===q||String(e.chapter)===q):[];
      for(const e of exact.length?exact:entries){
        const start=pages[e.first].page,end=pages[e.last].page;
        if(number!==null){
          if(!e.ayahs.has(number))continue;
          const idx=e.ayahs.get(number);
          add(e.title+" · "+number+". ayet","Sayfa "+pages[idx].page,()=>jump(idx,e.chapter,number),false);
        }else{
          const here=pages[current].sections.some(s=>s.chapter===e.chapter);
          add(e.title,start===end?"Sayfa "+start:"Sayfa "+start+"–"+end,()=>jump(e.first,e.chapter,e.firstAyah),here);
        }
      }
    }
    if(!list.children.length)list.append(mk("p","Bu aramayla eşleşen sure, ayet veya sayfa yok."));
  };
  input.oninput=draw;
  input.onkeydown=e=>{if(e.key==="Enter"&&list.querySelectorAll("button").length===1){e.preventDefault();list.querySelector("button").click()}};
  draw();
});
function apply(){document.documentElement.dataset.theme=read("theme")==="dark"?"dark":"light";document.documentElement.style.setProperty("--size",({"small":"1rem","large":"1.43rem"})[read("size")]||"1.18rem")}
el("settings").onclick=()=>openPanel("Okuma ayarları",()=>{const t=mk("button",read("theme")==="dark"?"Açık temaya geç":"Koyu temaya geç");t.onclick=()=>{save("theme",read("theme")==="dark"?"light":"dark");apply();t.textContent=read("theme")==="dark"?"Açık temaya geç":"Koyu temaya geç"};body.append(t,mk("h3","Yazı boyutu"));for(const [key,label] of [["small","Küçük"],["medium","Normal"],["large","Büyük"]]){const b=mk("button",label);b.onclick=()=>{save("size",key);apply()};body.append(b)}body.append(mk("h3","Metin ve yöntem"),mk("p","Türkçe metin, Hafs rivayetindeki Arapça metinden doğrudan çevrilmiştir. Hazır bir Türkçe meal kullanılmamıştır. Bu, yapay zekâ ile hazırlanmış bir çeviri taslağıdır ve uzman incelemesinden geçmemiştir. Açıklamalar çeviriden ayrı okuma notlarıdır; tefsir değildir."));const a=mk("a","Arapça metin: Medine Mushafı");a.href="https://quran.com/ar/page/1";body.append(a)});
window.addEventListener("keydown",e=>{if(panels.open||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==="ArrowLeft")turn(-1);if(e.key==="ArrowRight")turn(1)});
el("leaf").addEventListener("touchstart",e=>{const p=e.changedTouches[0];pointer=[p.clientX,p.clientY]},{passive:true});el("leaf").addEventListener("touchend",e=>{if(!pointer||panels.open)return;const p=e.changedTouches[0], dx=p.clientX-pointer[0],dy=p.clientY-pointer[1];pointer=null;if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(dy))turn(dx<0?1:-1)},{passive:true});
function showHash(){
 const pair=location.hash.match(/^#ayet-(\d+)-(\d+)$/);
 if(pair){const c=Number(pair[1]),v=Number(pair[2]);const i=directory.get(c)?.ayahs.get(v);if(i!==undefined){jump(i,c,v);return}}
 clearAudio();
 const n=location.hash.match(/^#sayfa-(\d+)$/)?.[1];const i=findPage(n||read("page"));render(i<0?0:i);
}
apply();
const savedView=view;
view="tr";syncView();showHash();
if(savedView!=="tr")chooseView(savedView);
window.addEventListener("hashchange",showHash);

"use strict";
const chapters=[
{title:"الفنار طفى!",line:"كان الولد يراجع درسه. رفع راسه صوب الدريشة… لمح ضوّ الفنار يرمش، وعقبها اختفى.",art:"room",effect:"dark",chapter:"الحكاية الأولى",next:"ابدأ الحكاية"},
{title:"نلحق على الدرب؟",line:"ركب الولد البوم. قال النوخذة: «من غير ضوّ الفنار ما نعرف وين الجزيرة. تمسّك… بنبحر!»",art:"crew",effect:"rock",chapter:"على ظهر البوم",next:"ندشّ الضباب"},
{title:"شايف شي جدامك؟",line:"لفّ الضباب البوم من كل صوب. قال النوخذة: «زيح الضباب بإصبعك… يمكن تشوف طرف الجزيرة».",art:"sea",effect:"fog",chapter:"وسط الضباب",next:"شفت الجزيرة"},
{title:"شغّل ساعة الفنار",line:"قال النوخذة: «جاوب السؤال عشان يرجع ضوّ الفنار».",art:"sea",effect:"quiz",chapter:"سؤال الفنار",next:"شوف النور"},
{title:"رجّعنا الضوّ!",line:"أضاء الفنار وشقّ ضوّه الضباب. جدام البوم ظهرت جزيرة ما كانوا شايفينها من قبل.",art:"island",effect:"lit",chapter:"أول جزيرة",next:"افتح الخريطة"},
{title:"الرحلة توّها بادية",line:"قال النوخذة: «نوّرت الفنار! جاهز تكتشف باقي الجزر؟»",art:"island",effect:"map",chapter:"خريطة الجزر"}
];
const el=(id)=>document.getElementById(id);
const stage=el("stage"), next=el("next"), back=el("back"), restart=el("restart");
const opts=[...el("quiz").querySelectorAll("button")];
let page=0, fog=0, solved=false, attempt="", touch=null;
const ar=n=>String(n);
["crew","sea","island"].forEach(a=>{const p=new Image();p.src="art/"+a+".webp"});
function show(move=false){
 const c=chapters[page]; document.title=c.title+" | تحدي الستين";
 el("title").textContent=c.title;el("line").textContent=c.line;el("chapter").textContent=c.chapter;
 const newSrc="art/"+c.art+".webp"; if(el("art").getAttribute("src")!==newSrc)el("art").src=newSrc;
 stage.dataset.art=c.art;stage.dataset.effect=c.effect;el("effect").style.opacity="";
 el("map").hidden=page!==5;el("fogControls").hidden=page!==2;el("quiz").hidden=page!==3;
 next.hidden=page===5;el("download").hidden=page!==5;el("web").hidden=page!==5;restart.hidden=page!==5;el("swipeTip").hidden=page===5;
 if(c.next) next.textContent=c.next;
 back.disabled=page===0;el("counter").textContent="الصفحة "+ar(page+1)+" من 6";
 el("steps").replaceChildren(...chapters.map((_,i)=>{const n=document.createElement("i");n.className=i===page?"on":"";return n}));
 el("feedback").textContent="";
 opts.forEach(o=>{o.disabled=solved;o.setAttribute("aria-pressed",String(solved&&o.dataset.answer==="right"))});
 gate();
 if(move){const host=el("page");host.classList.remove("flip");void host.offsetWidth;host.classList.add("flip");
  setTimeout(()=>host.classList.remove("flip"),520);window.scrollTo(0,0);el("title").focus({preventScroll:true});}
}
function gate(){
 next.disabled=(page===2&&fog<75)||(page===3&&!solved);
 if(page===2){el("fogRange").value=fog;el("effect").style.opacity=1-fog/100;el("feedback").textContent=fog>=75?"زين! هذي الجزيرة، بس الفنار للحين طافي.":""}
 if(page===3){stage.dataset.effect=solved?"lit":"quiz";const view=solved?"island":"sea";stage.dataset.art=view;const src="art/"+view+".webp";if(el("art").getAttribute("src")!==src)el("art").src=src;el("feedback").textContent=solved?"صح! كانوا يستخدمون شعلة نار عشان ينوّر الفنار.":attempt}
}
function move(step){if(step>0&&next.disabled)return;const p=page+step;if(p<0||p>=chapters.length)return;page=p;if(p===3&&step<0){solved=false;attempt=""}show(true)}
next.onclick=()=>move(1);back.onclick=()=>move(-1);
restart.onclick=()=>{page=0;fog=0;solved=false;attempt="";show(true)};
el("fogRange").oninput=e=>{fog=Number(e.target.value);gate()};
el("fogButton").onclick=()=>{fog=100;gate();next.focus()};
opts.forEach(o=>o.onclick=()=>{if(solved)return;if(o.dataset.answer==="right"){solved=true;opts.forEach(k=>{k.disabled=true;k.setAttribute("aria-pressed",String(k===o))})}else{attempt="مو مشكلة، جرّب غيرها. فكّر: شنو يعطي ضوّ ودفا؟";opts.forEach(k=>k.setAttribute("aria-pressed",String(k===o)))}gate();if(solved)next.focus()});
stage.addEventListener("pointerdown",e=>{if(!e.isPrimary||e.button!==0)return;touch={x:e.clientX,y:e.clientY,old:fog,p:page};stage.setPointerCapture?.(e.pointerId)});
stage.addEventListener("pointermove",e=>{if(!touch||touch.p!==2)return;const d=e.clientX-touch.x;if(Math.abs(d)>Math.abs(e.clientY-touch.y)&&Math.abs(d)>5){fog=Math.min(100,Math.max(touch.old,Math.round(Math.abs(d)/120*100)));gate()}});
stage.addEventListener("pointerup",e=>{if(!touch)return;const d=e.clientX-touch.x;const dy=e.clientY-touch.y;const p=touch.p;touch=null;if(p!==2&&Math.abs(d)>60&&Math.abs(d)>1.4*Math.abs(dy))move(d<0?1:-1)});
stage.addEventListener("pointercancel",()=>{touch=null});
document.addEventListener("keydown",e=>{if(e.target.closest("input,button,a"))return;if(e.key==="ArrowLeft"){e.preventDefault();move(1)}else if(e.key==="ArrowRight"){e.preventDefault();move(-1)}});
show();

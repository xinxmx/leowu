import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const JS_PATH = path.join(ROOT, "dist", "assets", "index-hmw702nq.js");

const HOME_FROM =
  'return U("section",{id:"home","aria-label":"首页照片墙",children:[i(rz,{photos:a,onOpen:Q}),(()=>{let E=Pb(new Date),s=(e?.socialPosts??[]).filter((l)=>Pb(new Date(l.publishedAt))===E),D=(e?.latest??[]).filter((l)=>l.publishedAt&&Pb(new Date(l.publishedAt))===E);if(s.length===0&&D.length===0)return null;return U("div",{className:"paper-card relative mx-auto mt-16 max-w-3xl px-6 py-7 sm:px-10",children:[U("div",{className:"flex flex-wrap items-end justify-between gap-3",children:[i("h2",{className:"font-black-title text-2xl italic",children:i("span",{className:"marker-underline",children:"今日最新"})}),U("button",{type:"button",onClick:c,className:"pill-hover rounded-full bg-[var(--accent)] px-5 py-1 text-sm font-bold text-[#04150b] hover:opacity-80",children:["看全部动态 ",i("span",{"aria-hidden":!0,children:"→"})]})]}),U("ul",{className:"mt-5 space-y-3",children:[s.slice(0,4).map((l)=>U("li",{className:"flex items-center gap-3 text-sm",children:[NJ(l)&&i("img",{src:NJ(l),alt:`${l.accountName}在${M7[l.platform]}的头像`,className:"h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-white/20",loading:"lazy"}),i(Cc,{tone:"ink",children:M7[l.platform]}),U("a",{href:l.url,target:"_blank",rel:"noreferrer",className:"min-w-0 truncate font-bold hover:underline hover:decoration-2 hover:underline-offset-4",children:[l.accountName,l.text?`：${l.text}`:""]})]},`post-${l.id}`)),D.slice(0,Math.max(0,4-s.length)).map((l)=>U("li",{className:"flex items-center gap-3 text-sm",children:[i(Cc,{tone:l.region==="domestic"?"yellow":"ink",children:l.region==="domestic"?"国内":"国外"}),i("a",{href:l.url,target:"_blank",rel:"noreferrer",className:"min-w-0 truncate font-bold hover:underline hover:decoration-2 hover:underline-offset-4",children:l.title})]},`news-${l.id}`))]})]})})(),b!=null&&i(az,{photos:a,index:b,onClose:()=>Q(null),onStep:n})]})}';

const HOME_TO =
  'return U("section",{id:"home","aria-label":"首页照片墙",children:[i(rz,{photos:a,onOpen:Q}),b!=null&&i(az,{photos:a,index:b,onClose:()=>Q(null),onStep:n})]})}';

const HEADER_FROM =
  'U("div",{className:"flex items-center justify-between gap-4 px-2 pt-2.5",children:[i("div",{className:"min-w-0",children:q==="home"&&i(Qz,{})}),';

const HEADER_TO =
  'U("div",{className:"px-2 pt-2.5",children:[U("div",{className:"flex items-center justify-between gap-4",children:[i("div",{className:"min-w-0",children:q==="home"&&i(Qz,{})}),';

const HEADER_END_FROM = 'children:i2.find((f)=>f.id===q)?.en})]})]})';

const HEADER_END_TO =
  'children:i2.find((f)=>f.id===q)?.en})]})]}),q==="home"&&J&&(()=>{let E=Pb(new Date),s=(J.socialPosts??[]).filter((l)=>l.publishedAt&&Pb(new Date(l.publishedAt))===E&&(l.accountKind==="self"||l.accountKind==="studio"||l.accountKind==="brand"));return U("div",{id:"home-today","aria-label":"今日最新",className:"flex w-full min-w-0 items-center gap-2 overflow-x-auto",onWheel:(ev)=>{if(Math.abs(ev.deltaY)>Math.abs(ev.deltaX))ev.currentTarget.scrollLeft+=ev.deltaY},children:[i("span",{className:"shrink-0 rounded-full bg-[var(--accent)] px-2.5 py-0.5 font-mono-label text-[10px] font-bold leading-5 text-[#04150b]",children:"今日"}),s.length===0?i("span",{className:"shrink-0 whitespace-nowrap text-xs text-[var(--dim)]",children:"今天暂无新动态"}):s.map((l)=>i("a",{href:l.url,target:"_blank",rel:"noreferrer",title:`${l.accountName}${l.text?`：${l.text}`:""}`,className:"pill-hover shrink-0 whitespace-nowrap rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs text-[var(--text)] hover:border-[var(--accent)] hover:text-white",children:(l.text||l.accountName||"新动态").replace(/\\s+/g," ").trim().slice(0,18)},`today-${l.id}`)),i("button",{type:"button",onClick:()=>Y("latest"),className:"pill-hover shrink-0 whitespace-nowrap rounded-full border border-white/20 px-3 py-1 text-xs font-bold text-[var(--dim)] hover:border-[var(--accent)] hover:text-white",children:"全部"})]})})()]})';

const PHOTO_RELAYOUT_FROM =
  "let n7=Ye(!0);H(()=>{if(n7.current){n7.current=!1;return}ae(60)},[e]);";
const PHOTO_RELAYOUT_TO =
  "H(()=>{if(Q.w<=0||!R.current)return;let V=b.current?.getBoundingClientRect();if(!V)return;Z(R.current.z,{x:t.current.x+K.current.planeW/2,y:t.current.y+K.current.planeH/2},V.width,V.height)},[e]);";
const PHOTO_RECENTER_FROM =
  "if(Math.hypot(m.x-S,m.y-y)>180||O>1.12||O<0.89)Z(V.z,m,h.width,h.height)";
const PHOTO_RECENTER_TO = "if(O>1.12||O<0.89)Z(V.z,{x:S,y},h.width,h.height)";
const PHOTO_CLICK_FROM = "onClick:()=>c(V)";
const PHOTO_CLICK_TO =
  "onClick:()=>{let I=e.findIndex((G)=>G.src===T.src&&G.postUrl===T.postUrl);c(I<0?V:I)}";

const WORK_YEARS_FROM =
  'a=j1(()=>[...new Set(e.map((B)=>B.year).filter((B)=>B!=null))].sort((B,C)=>C-B),[e])';
const WORK_YEARS_TO =
  'a=j1(()=>[...new Set(e.filter((B)=>c==="all"||c==="upcoming"||c==="other"||B.kind===c).map((B)=>B.year).filter((B)=>B!=null&&B!==""))].sort((B,C)=>C-B),[e,c])';
const WORK_TYPE_FROM =
  'onChange:(B)=>{if(b(B),B==="upcoming"||B==="other")J("all")}';
const WORK_TYPE_TO =
  'onChange:(B)=>{b(B);J("all")}';

let js = fs.readFileSync(JS_PATH, "utf8");
let changed = false;

if (!js.includes('id:"home-today"')) {
  if (!js.includes(HOME_FROM)) throw new Error("homepage photo-wall snippet not found");
  if (!js.includes(HEADER_FROM)) throw new Error("homepage countdown row not found");
  if (js.split(HEADER_END_FROM).length !== 2) throw new Error("homepage countdown row end is not unique");
  js = js.replace(HOME_FROM, HOME_TO).replace(HEADER_FROM, HEADER_TO).replace(HEADER_END_FROM, HEADER_END_TO);
  changed = true;
}

if (!js.includes(PHOTO_CLICK_TO)) {
  if (js.split(PHOTO_RELAYOUT_FROM).length !== 2) throw new Error("photo wall relayout snippet is not unique");
  if (js.split(PHOTO_CLICK_FROM).length !== 2) throw new Error("photo click snippet is not unique");
  js = js.replace(PHOTO_RELAYOUT_FROM, PHOTO_RELAYOUT_TO).replace(PHOTO_CLICK_FROM, PHOTO_CLICK_TO);
  changed = true;
}

if (!js.includes(PHOTO_RECENTER_TO)) {
  if (js.split(PHOTO_RECENTER_FROM).length !== 2) throw new Error("photo wall recenter snippet is not unique");
  js = js.replace(PHOTO_RECENTER_FROM, PHOTO_RECENTER_TO);
  changed = true;
}

if (!js.includes(WORK_YEARS_TO)) {
  if (js.split(WORK_YEARS_FROM).length !== 2) throw new Error("works year list snippet is not unique");
  if (js.split(WORK_TYPE_FROM).length !== 2) throw new Error("works type change snippet is not unique");
  js = js.replace(WORK_YEARS_FROM, WORK_YEARS_TO).replace(WORK_TYPE_FROM, WORK_TYPE_TO);
  changed = true;
}

if (changed) fs.writeFileSync(JS_PATH, js);
console.log(changed ? "patched homepage, photo wall and works years" : "homepage, photo wall and works years already patched");

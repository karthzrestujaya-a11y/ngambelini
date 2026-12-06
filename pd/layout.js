/* Practice Desk layout: Today first, then work grouped the way the firm splits it.
   Laptop: navy menu on the left. Phone: the same menu as a bar along the bottom. */
(function(){
  "use strict";
  const GROUPS=[
    {k:"today",t:"Today",i:"☀",views:[["dashboard","Overview"],["deadlines","All deadlines"],["board","Staff board"]]},
    {k:"acc",t:"Accounting",i:"📒",views:[["documents","Documents"],["bank","Bank statements"],["ledgers","Ledgers"],["ask","Ask Susila"],["reminders","Reminders"]]},
    {k:"tax",t:"Tax",i:"🧾",views:[["tax","Tax status"]]},
    {k:"aud",t:"Audit",i:"🔍",views:[["audit","Audit jobs"]]},
    {k:"sec",t:"Company Secretary",i:"🏛",views:[["company","Company profile"],["requests","Client requests"]]},
    {k:"cli",t:"Clients",i:"👥",views:[["clients","All clients"],["setup","Setup"]]}
  ];

  /* ---- Audit view: Sdn Bhd clients that need an audit, with their audit stage ---- */
  VIEWS.audit=function(today){
    if(S.clients.size===0) return emptyState();
    const list=clientList().filter(c=>c.type!=="enterprise"&&c.audit!==false);
    const rows=list.map(c=>{ const j=jobOf(c,today), ss=stageState(c,j), a=ss.find(s=>s.k==="aud"||s.t==="Audit"); return {c,j,ss,a}; });
    const done=rows.filter(r=>r.a&&r.a.done).length;
    const tile=(cls,v,l)=>h("div",{class:"tile "+cls},h("div",{class:"n",text:v}),h("div",{class:"l",text:l}));
    const box=h("div",{class:"list"});
    for(const r of rows){
      const open=UI.open===r.c.id, st=!r.a?"warn":r.a.done?"good":r.a.count?"warn":"bad";
      box.append(h("div",{class:"row "+st},
        h("div",null,h("span",{class:"t",text:r.c.name})," ",pill("plain","FYE "+MON[(Number(r.c.fyeMonth)||12)-1]+" "+r.j.fy)),
        h("button",{class:open?"":"ghost",onclick:()=>{UI.open=open?"":r.c.id;render();}},open?"Close":"Open"),
        h("div",{class:"chips"},r.a?pill(st,r.a.done?"Audit finished":r.a.count?"Audit in progress":"Audit not started"):pill("warn","No audit stage"))));
      if(open) box.append(clientDetail(r.c,r.j,r.ss));
    }
    return h("div",null,
      h("p",{class:"sub"},"Every Sdn Bhd needs its accounts audited each year. Tick the audit steps here as they happen."),
      h("div",{class:"tiles"},tile("acc",rows.length,"Companies needing audit"),tile("good",done,"Audits finished"),tile("bad",rows.length-done,"Audits still open")),
      box,rows.length===0?h("div",{class:"empty"},"No Sdn Bhd clients yet."):null);
  };

  /* ---- styles ---- */
  const css=`
  :root{--nav:#0f2742;--nav2:#16345a;--navInk:#dbe7ff;--navOn:#ffffff;--hi:#f5b21b}
  body{background:linear-gradient(180deg,#eef2fb 0,#f6f7fb 260px)}
  #tabs,.areas{display:none!important}
  .pd-side{position:fixed;inset:0 auto 0 0;width:232px;background:var(--nav);color:var(--navInk);display:flex;flex-direction:column;z-index:20;box-shadow:2px 0 12px #0002}
  .pd-brand{padding:20px 18px 14px;border-bottom:1px solid #ffffff14}
  .pd-brand b{display:block;font:600 21px/1.1 var(--display);color:#fff;letter-spacing:.02em}
  .pd-brand span{font-size:12px;opacity:.7}
  .pd-menu{display:flex;flex-direction:column;gap:2px;padding:10px 10px;overflow:auto;flex:1}
  .pd-menu a{display:flex;align-items:center;gap:11px;padding:11px 12px;border-radius:9px;color:var(--navInk);text-decoration:none;font-weight:500;font-size:15px}
  .pd-menu a .ic{width:22px;text-align:center;font-size:17px}
  .pd-menu a:hover{background:var(--nav2)}
  .pd-menu a[aria-current=page]{background:#fff;color:var(--nav);font-weight:700}
  .pd-menu a .bd{margin-left:auto;background:#d93025;color:#fff;font:600 11.5px var(--mono);padding:1px 7px;border-radius:99px}
  .pd-foot{padding:12px 18px;font-size:11.5px;opacity:.6;border-top:1px solid #ffffff14}
  .wrap{margin-left:232px;max-width:none;padding:18px 28px 40px}
  .wrap>*{max-width:1120px}
  header.top{align-items:center}
  header.top h1{display:none}
  .pd-search{flex:1 1 320px;max-width:460px}
  .pd-search input{width:100%;padding:10px 14px;border-radius:10px;border:1px solid var(--line);font-size:15px;box-shadow:0 1px 2px #0001}
  .pd-title{font:600 25px/1.1 var(--display);margin:16px 0 4px;color:var(--ink)}
  .pd-sub{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 16px}
  .pd-sub a{padding:7px 14px;border-radius:99px;border:1px solid var(--line);background:var(--card);color:var(--ink);text-decoration:none;font-size:14px;font-weight:500}
  .pd-sub a[aria-current=page]{background:var(--nav);border-color:var(--nav);color:#fff}
  .panel,.row,.tile,.brief,.empty{box-shadow:0 1px 3px #1a2a5010}
  .tile{border-radius:12px;padding:16px;border-top-width:5px}
  .tile .n{font-size:34px}
  .row{border-radius:10px}
  .brief{border-radius:12px;border-left-color:var(--hi)}
  button,.btn{border-radius:8px}
  @media(max-width:899px){
    .pd-side{inset:auto 0 0 0;width:auto;height:auto;flex-direction:row;box-shadow:0 -2px 10px #0003}
    .pd-brand,.pd-foot{display:none}
    .pd-menu{flex-direction:row;padding:4px;gap:0;overflow-x:auto;width:100%}
    .pd-menu a{flex:1 0 64px;flex-direction:column;gap:2px;padding:7px 4px;font-size:11px;text-align:center;border-radius:8px}
    .pd-menu a .ic{font-size:19px;width:auto}
    .pd-menu a .bd{position:absolute;margin:0 0 0 22px;font-size:10px}
    .wrap{margin-left:0;padding:12px 12px 92px}
    .pd-title{font-size:21px}
    elevenlabs-convai{bottom:72px!important;position:fixed}
    header.top .sub{display:none}
  }
  @media(prefers-color-scheme:dark){body{background:var(--paper)}}
  @media print{.pd-side{display:none}.wrap{margin:0}}`;
  const st=document.createElement("style"); st.textContent=css; document.head.append(st);

  /* ---- build menu, search, title ---- */
  const wrap=document.querySelector(".wrap");
  const side=h("aside",{class:"pd-side","aria-label":"Main menu"},
    h("div",{class:"pd-brand"},h("b",{text:"Practice Desk"}),h("span",{text:"Accounts · Tax · Audit · Secretarial"})),
    h("nav",{class:"pd-menu",id:"pd-menu"}),
    h("div",{class:"pd-foot",text:"Pilot version"}));
  document.body.prepend(side);
  const top=wrap.querySelector("header.top");
  const dl=h("datalist",{id:"pd-clients"});
  const search=h("input",{type:"search",placeholder:"🔎  Find a company…","aria-label":"Find a company",list:"pd-clients"});
  search.addEventListener("change",()=>{ const c=clientList().find(x=>x.name.toLowerCase()===search.value.trim().toLowerCase()); if(!c) return; UI.open=c.id; search.value=""; if(location.hash!=="#dashboard") location.hash="#dashboard"; else render(); setTimeout(()=>{ const r=[...document.querySelectorAll(".row .t")].find(t=>t.textContent===c.name); if(r) r.scrollIntoView({block:"center",behavior:"smooth"}); },150); });
  top.prepend(h("div",{class:"pd-search"},search,dl));
  const title=h("div",{class:"pd-title"}), sub=h("nav",{class:"pd-sub","aria-label":"Pages in this section"});
  const banner=document.getElementById("banner"); banner.before(title,sub);

  function allowed(g){ const p=window.pdPages; if(p==="acc") return g.k!=="sec"; if(p==="sec") return g.k==="sec"||g.k==="cli"; return true; }
  function groupOf(v){ return GROUPS.find(g=>g.views.some(x=>x[0]===v))||GROUPS[0]; }

  function paint(){
    const v=(location.hash||"").slice(1), cur=VIEWS[v]?v:"dashboard", g=groupOf(cur);
    let od=0; try{ od=allItems(todayUTC()).filter(i=>i.state==="bad").length; }catch(e){}
    const menu=document.getElementById("pd-menu"); menu.textContent="";
    for(const x of GROUPS){ if(!allowed(x)) continue;
      const first=x.views.find(y=>VIEWS[y[0]]); if(!first) continue;
      menu.append(h("a",{href:"#"+(x===g?cur:first[0]),"aria-current":x===g?"page":null},
        h("span",{class:"ic","aria-hidden":"true",text:x.i}),h("span",{text:x.t}),x.k==="today"&&od?h("span",{class:"bd",text:od}):null)); }
    const avail=g.views.filter(y=>VIEWS[y[0]]);
    title.textContent=g.k==="today"?"Today":g.t;
    sub.textContent=""; sub.hidden=avail.length<2;
    for(const [k,t] of avail) sub.append(h("a",{href:"#"+k,"aria-current":k===cur?"page":null},t));
    dl.textContent=""; try{ for(const c of clientList()) dl.append(h("option",{value:c.name})); }catch(e){}
  }
  const base=render;
  window.render=render=function(){ base(); try{ paint(); }catch(e){ console.error(e); } };
  window.addEventListener("hashchange",()=>{ try{ paint(); }catch(e){} });
  paint();
})();

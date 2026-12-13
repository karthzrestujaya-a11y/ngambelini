/* Practice Desk: four work areas on top (13 Dec 2026, Kaarti's decision).
   Accounts, Tax, Audit, Company Secretary. Each area only shows the companies that use that service
   (client.services.acc / tax / aud / sec). Clients and Setup stay open in every area so the admin can
   tick each company's services. Client logins (window.pdClient) are left exactly as before. */
(function(){
  if(typeof render!=="function"||typeof VIEWS!=="object") return;
  const AREA={
    acc:{t:"Accounts",tabs:["dashboard","deadlines","documents","bank","ask","ledgers","reminders","board"]},
    tax:{t:"Tax",tabs:["tax"]},
    aud:{t:"Audit",tabs:["audit"]},
    sec:{t:"Company Secretary",tabs:["company","requests","cosec","cosec-cal","cosec-reg","cosec-res"]}
  };
  const ORDER=["acc","tax","aud","sec"];
  const COMMON=["clients","setup","country"];
  let area="acc";

  const st=document.createElement("style");
  st.textContent=".areas:not(.areas4){display:none!important}"+
    ".areas4{display:grid!important;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0 0}"+
    ".areas4 button{padding:12px 6px;font-size:15px;font-weight:700;background:var(--card);color:var(--ink);border:2px solid var(--line);border-radius:8px;min-width:0}"+
    ".areas4 button[aria-pressed=true]{background:var(--accent);color:#fff;border-color:var(--accent)}"+
    ".areas4 button small{display:block;font-weight:500;font-size:12px;opacity:.85}"+
    "@media(max-width:520px){.areas4{grid-template-columns:repeat(2,1fr)}}";
  document.head.append(st);

  const nav=document.getElementById("tabs");
  if(nav&&!nav.querySelector('a[href="#audit"]')){
    const a=document.createElement("a"); a.href="#audit"; a.textContent="Audit jobs";
    const t=nav.querySelector('a[href="#tax"]'); if(t) t.after(a); else nav.append(a);
  }

  const has=(c,k)=>!!((c&&c.services)||{})[k];
  const realList=clientList;
  const filtering=()=>!window.pdClient;
  // Each area only sees its own companies. Clients/Setup see everyone.
  clientList=function(){
    const all=realList();
    if(!filtering()) return all;
    const tab=(location.hash||"").replace("#","").split("?")[0]||"dashboard";
    if(COMMON.includes(tab)) return all;
    return all.filter(c=>has(c,area));
  };
  const countOf=k=>realList().filter(c=>has(c,k)).length;

  const bar=h("div",{class:"areas areas4",role:"group","aria-label":"Work area"});
  const btn={};
  for(const k of ORDER){
    btn[k]=h("button",{type:"button",onclick:()=>{ area=k; location.hash="#"+AREA[k].tabs[0]; render(); }},AREA[k].t);
    bar.append(btn[k]);
  }
  if(nav) nav.parentNode.insertBefore(bar,nav);

  VIEWS.audit=function(today){
    if(S.clients.size===0) return emptyState();
    const list=clientList().filter(c=>has(c,"aud"));
    const rows=list.map(c=>{ const j=jobOf(c,today), ss=stageState(c,j), a=ss.find(s=>s.k==="aud"); return {c,j,ss,a}; });
    const done=rows.filter(r=>r.a&&r.a.done).length;
    const tile=(cls,v,l)=>h("div",{class:"tile "+cls},h("div",{class:"n",text:v}),h("div",{class:"l",text:l}));
    const box=h("div",{class:"list"});
    for(const r of rows){
      const open=UI.open===r.c.id, s=!r.a?"warn":r.a.done?"good":r.a.count?"warn":"bad";
      box.append(h("div",{class:"row "+s},
        h("div",null,h("span",{class:"t",text:r.c.name})," ",pill("plain","FYE "+MON[(Number(r.c.fyeMonth)||12)-1]+" "+r.j.fy)),
        h("button",{class:open?"":"ghost",onclick:()=>{UI.open=open?"":r.c.id;render();}},open?"Close":"Open"),
        h("div",{class:"chips"},r.a?pill(s,r.a.done?"Audit finished":r.a.count?"Audit in progress":"Audit not started"):pill("warn","No audit stage (enterprise)"))));
      if(open) box.append(clientDetail(r.c,r.j,r.ss));
    }
    return h("div",null,
      h("p",{class:"sub"},"Only companies ticked for Audit are shown here. Tick the audit steps as they happen."),
      h("div",{class:"tiles"},tile("acc",rows.length,"Audit companies"),tile("good",done,"Audits finished"),tile("bad",rows.length-done,"Audits still open")),
      box,rows.length===0?h("div",{class:"empty"},"No companies are ticked for Audit yet. Tick Audit on the company in Clients."):null);
  };

  const areaOf=tab=>{ for(const k of ORDER) if(AREA[k].tabs.includes(tab)) return k; return null; };
  const base=render;
  render=function(){
    const tab=(location.hash||"").replace("#","").split("?")[0]||"dashboard";
    const a=areaOf(tab); if(a) area=a;
    base();
    const client=!!window.pdClient;
    bar.style.display=client?"none":"";
    for(const k of ORDER){
      btn[k].setAttribute("aria-pressed",String(area===k));
      btn[k].replaceChildren(document.createTextNode(AREA[k].t),h("small",{text:countOf(k)+" companies"}));
    }
    if(client||!nav) return;
    for(const el of nav.querySelectorAll("a")){
      const k=el.getAttribute("href").slice(1), show=AREA[area].tabs.includes(k)||COMMON.includes(k);
      el.hidden=!show; el.style.display=show?"":"none";
    }
  };
  render();
})();

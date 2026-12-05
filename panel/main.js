(()=>{var b="openchamber.sdk",I=1;var Lt=`
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [data-oc-scrolling] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [data-oc-scrolling] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [data-oc-scrolling]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [data-oc-scrolling] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;function Pt(e){let o=e.documentElement;if(o.hasAttribute("data-oc-scrollbar-activity"))return;o.setAttribute("data-oc-scrollbar-activity","");let t=new WeakMap;e.addEventListener("scroll",(r)=>{let s=r.target===e?o:r.target;if(!(s instanceof Element))return;if(!s.hasAttribute("data-oc-scrolling"))s.setAttribute("data-oc-scrolling","");let l=t.get(s);if(l!==void 0)clearTimeout(l);t.set(s,setTimeout(()=>{t.delete(s),s.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var cr=`(${Pt.toString()})(document);`;var wt=128,Dt=65536;var it=128;var at=65536;var Gt=8000,Ht=192000,$t=120000;var Jo=(e)=>{let o=[],t=0,r=0;return{push:(s)=>{o.push(s),r+=s.length;while(r-t>e&&o.length>1){let l=o.shift();r-=l?.length??0,t=0}},pull:(s)=>{let l=0;while(l<s.length&&o.length>0){let a=o[0],c=Math.min(s.length-l,a.length-t);if(s.set(a.subarray(t,t+c),l),l+=c,t+=c,t>=a.length)o.shift(),r-=a.length,t=0}s.fill(0,l)},clear:()=>{o.length=0,t=0,r=0},get size(){return r-t}}};var qo=/^[a-z][a-z0-9-]{0,39}$/;var Yo=(e)=>Object(e)===e&&!Array.isArray(e),Xt=(e,o)=>Object.keys(e).every((t)=>o.includes(t)),Qo=(e)=>String(e)===e&&e.length>=1&&e.length<=60,Zo=(e)=>String(e)===e&&e.length>=1&&e.length<=80,en=(e)=>{if(!Array.isArray(e)||e.length>4)return!1;let o=new Set;for(let t of e){if(!Yo(t)||!qo.test(t.id)||!Qo(t.label))return!1;if(t.disabled!==void 0&&t.disabled!==!0&&t.disabled!==!1)return!1;if(o.has(t.id))return!1;if(o.add(t.id),t.kind==="button"){if(!Xt(t,["kind","id","label","disabled"]))return!1;continue}if(t.kind!=="select"||!Xt(t,["kind","id","label","value","options","disabled"]))return!1;if(!Zo(t.value)||!Array.isArray(t.options)||t.options.length<1||t.options.length>16)return!1;let r=new Set;for(let s of t.options){if(!Yo(s)||!Xt(s,["value","label"])||!Zo(s.value)||!Qo(s.label)||r.has(s.value))return!1;r.add(s.value)}if(!r.has(t.value))return!1}return!0};var tn=["{id}","{segment}","{segments+}"];var is=new Set(tn);var on=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var us=new Set(on);var ct=20000000,lt=256;var Vt=(e)=>("bytes"in e)?e.bytes.byteLength:e.content.length,nn=(e,o)=>{if(e.path!==o.path||e.readOnly!==o.readOnly)return!1;if(e.encoding==="text"||o.encoding==="text")return e.encoding==="text"&&o.encoding==="text"&&e.content===o.content;if(e.bytes.byteLength!==o.bytes.byteLength)return!1;for(let t=0;t<e.bytes.byteLength;t+=1)if(e.bytes[t]!==o.bytes[t])return!1;return!0};var rn=/^[A-Za-z0-9_-]{1,80}$/;var sn=["left","right","top","bottom"];var an=(e,o=0,t={remaining:16000})=>{if(--t.remaining<0||o>=32)return!1;if(e===null)return!0;let r=Array.isArray(e)?e:Object(e)===e?Object.values(e):[];for(let s of r)if(!an(s,o+1,t))return!1;return!0},Bt=(e)=>{if(e===null||e===!0||e===!1)return!0;if(Array.isArray(e))return Object.keys(e).every((o)=>/^(0|[1-9]\d*)$/.test(o)&&Number(o)<e.length)&&e.every(Bt);if(Object(e)===e){let o=Object.getPrototypeOf(e);return(o===null||o===Object.prototype)&&Object.values(e).every(Bt)}return String(e)===e||Number.isFinite(e)},Ft=(e)=>{try{if(String(e.id)!==e.id||!rn.test(e.id)||!Number.isFinite(e.anchor.x)||Math.abs(e.anchor.x)>1e5||!Number.isFinite(e.anchor.y)||Math.abs(e.anchor.y)>1e5||!Number.isFinite(e.anchor.width)||!Number.isFinite(e.anchor.height)||e.anchor.width<=0||e.anchor.height<=0||e.anchor.width>1e5||e.anchor.height>1e5||!Number.isInteger(e.width)||e.width<160||e.width>640||!Number.isInteger(e.height)||e.height<48||e.height>480||e.side!==void 0&&!sn.includes(e.side)||e.focus!==void 0&&e.focus!==!0&&e.focus!==!1||!an(e.data)||!Bt(e.data))return!1;return JSON.stringify(e.data).length<=16000}catch{return!1}};var cn=/^[0-9a-f]{7,64}$/i,ln=(e)=>cn.test(e),Kt=255,dn=(e,o,t)=>({openSurface:(r,s)=>e({channel:b,v:I,type:"open-surface",id:o(),payload:s===void 0?{surfaceId:r}:{surfaceId:r,options:s}}),openCommit:(r)=>ln(r)?e({channel:b,v:I,type:"open-commit",id:o(),payload:{sha:r}}):t("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:r})=>{let s=r.trim();if(!s||s.length>Kt)return t(`Base must contain 1 to ${Kt} characters.`);return e({channel:b,v:I,type:"open-walkthrough",id:o(),payload:{base:s}})}});var zt=2000;var pn=["file","directory","other","missing"],jt=(e)=>Boolean(e&&"sessionId"in e),Jt=(e)=>Boolean(e&&"sent"in e&&!("sessionId"in e));var dt=500,ut=32000,En=16000,_n=128,Sn=200,pt=2000,Tn=16000,fn=80,mn=200,An=16000;var On=2000;var Yt=20000,Et=1024,_t=2000000;var St=64000,Tt=8000,Qt=4000;var Zt=960000;var hn=999,Rn=1e4,Je=500,gn=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","UNSUPPORTED"],xn=["stopped","starting","ready","failed"],mr=new Set(gn),bn=(e)=>mr.has(e),In=(e)=>e&&bn(e)?e:"HOST_REJECTED",Le=(e)=>{if(e===void 0)return!1;if(e===null||e===!0||e===!1)return!0;if(String(e)===e)return!0;if(Number(e)===e)return Number.isFinite(e);if(Array.isArray(e))return e.every(Le);if(Object(e)===e)return Object.values(e).every(Le);return!1},Cn=(e)=>Le(e)&&JSON.stringify(e).length<=An,un=(e)=>e?.trim().slice(0,mn)??"",Ce=(e)=>{let o=e.id.trim().slice(0,_n),t=e.title.trim().slice(0,Sn),r=e.url.trim().slice(0,pt),s=e.text?.trim().slice(0,Tn),l=e.author?.trim().slice(0,fn),a=e.kind==="pull"?"pull":"issue",c={providerId:e.providerId.trim(),id:o,title:t||o,url:r,kind:a};if(s)c.text=s;if(l)c.author=l;if(a==="pull"){let E=un(e.branches?.head),m=un(e.branches?.base);if(E&&m)c.branches={head:E,base:m}}if(Cn(e.data))c.data=e.data;return c},qt=(e)=>{let o=Ce(e);if(e.projectId)o.projectId=e.projectId;if(e.navigation)o.navigation=e.navigation;if(e.worktree)o.worktree=e.worktree;return o},eo=(e)=>{let o={text:e.text.trim().slice(0,En)};if(e.send)o.send=!0;return o},to=(e)=>{if(e===null||!Number.isFinite(e))return null;return Math.min(hn,Math.max(0,Math.round(e)))},oo=(e)=>{if(!Number.isFinite(e))return 0;return Math.min(Rn,Math.max(0,Math.ceil(e)))};var Pe=(e)=>e.length>0&&e.length<=Et&&!e.includes("\x00")&&!e.includes("\\");var ft=(e)=>{if(!e.startsWith("/")||e.includes("\x00")||e.includes("\\")||e.includes("://"))return!1;if(e.length>On)return!1;return!e.split("/").some((t)=>t==="."||t==="..")},Ar=new Set(xn),no=(e)=>Boolean(e&&"status"in e&&Ar.has(String(e.status))&&!("body"in e)),mt=(e)=>Boolean(e&&"status"in e&&"body"in e&&Number.isInteger(e.status)),ro=(e)=>Boolean(e&&"content"in e&&String(e.content)===e.content),so=(e)=>Boolean(e&&"written"in e&&e.written===!0),io=(e)=>Boolean(e&&"entries"in e&&Array.isArray(e.entries)),Or=new Set(pn),ao=(e)=>Boolean(e&&"kind"in e&&"size"in e&&Or.has(String(e.kind))&&Number.isFinite(e.size)),co=(e)=>Boolean(e&&"text"in e&&String(e.text)===e.text&&!("status"in e)),hr=new Set(["workspace","shells","ready","directory","session","connection","settings","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),Rr=(e)=>Object(e)===e?e:null,Wt=(e)=>String(e)===e&&e.length>0,gr=(e)=>{if(!Wt(e.id))return null;if(e.ok===!0){let o={channel:b,v:I,type:"result",id:e.id,ok:!0};if(Object(e.payload)===e.payload)o.payload=e.payload;return o}if(e.ok===!1&&Wt(e.error))return{channel:b,v:I,type:"result",id:e.id,ok:!1,error:e.error,code:In(Wt(e.code)?e.code:void 0)};return null},lo=(e)=>{let o=Rr(e);if(!o||o.channel!==b||o.v!==I)return null;if(o.type==="result")return gr(o);if(!hr.has(String(o.type))||Object(o.payload)!==o.payload)return null;return o};var kn=(e,o,t,r)=>{let s={channel:b,v:I},l=(c)=>c!==void 0&&(!c.trim()||c.length>1024),a=()=>t("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(c)=>{if(l(c.sessionId))return t("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(c.sessionId!==void 0&&!r())return a();return e({...s,type:"session-link",id:o(),payload:{...Ce(c),sessionId:c.sessionId}})},sessionUnlink:({url:c,sessionId:E})=>{if(l(E))return t("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!r())return a();let m=c.trim().slice(0,pt);if(!m)return t("BAD_PATH","A link URL is required.");return e({...s,type:"session-unlink",id:o(),payload:{url:m,sessionId:E}})}}};var vn=(e)=>{if(!e||Object(e)!==e)return!1;let o=e;if(o.kind==="image"){let t=String(o.mime),r=String(o.dataUrl),s=o.background===null?null:String(o.background);return t===o.mime&&t.length>0&&r===o.dataUrl&&r.startsWith("data:")&&(s===null||s===o.background)}if(o.kind==="symbol"){let t=String(o.symbol),r=o.color===null?null:String(o.color);return t===o.symbol&&t.length>0&&(r===null||r===o.color)}return!1};var Mn=(e,o,t,r)=>{let s={channel:b,v:I},l=async(a)=>{if(a.kind!=="projects")t(a.projectId);let c=await e({...s,type:"workspace-read",id:o(),payload:a});if(!c||!("kind"in c)||!("state"in c)||c.kind!==a.kind)return r("Host did not return workspace data.");return c};return{listProjects:async()=>{let a=await l({kind:"projects"});if(a.kind!=="projects")return r("Expected projects.");return a},getProjectIcon:async(a)=>{t(a);let c=await e({...s,type:"project-icon",id:o(),payload:{projectId:a}});if(!vn(c))return r("Host did not return a project icon.");return c},listWorktrees:async(a)=>{let c=await l({kind:"worktrees",projectId:a});if(c.kind!=="worktrees")return r("Expected worktrees.");return c},listSessions:async(a)=>{let c=await l({kind:"sessions",projectId:a});if(c.kind!=="sessions")return r("Expected sessions.");return c}}};var Un=(e)=>("key"in e)&&("metaKey"in e)&&("ctrlKey"in e),xr=(e)=>(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="s";class O extends Error{code;constructor(e,o){super(o);this.name="HostRequestError",this.code=e}}var Nn=()=>Promise.reject(new O("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),At=()=>Promise.reject(new O("BAD_PATH",`File path must be 1 to ${Et} characters without NUL or backslash.`)),Ot=(e)=>{if(e===void 0)return;if(Object(e)!==e||Array.isArray(e)||e.scope!==void 0&&e.scope!=="instance"&&e.scope!=="device")throw new O("HOST_REJECTED",'Storage scope must be "instance" or "device".');return e.scope==="device"?"device":void 0},x=(e)=>(e.value+=1,`oc-${e.value}`),uo=(e={})=>{let o=e.target??("window"in globalThis?window:null);if(!o)throw new O("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let t=e.acceptSource??((n)=>n===o.parent),r=e.requestTimeoutMs??Yt,s=new Set,l=new Set,a=new Set,c=new Set,E=new Set,m=new Set,R=new Set,g=new Set,T=new Set,A=new Set,P=new Set,v=new Set,se=[],M=null,z=null,q=new Set,de=new Set,_=null,C=null,U=!1,V=new Map,J=new Map,k=new Map,L=!1,u={value:0},p=null,Se=null,ze=!1,je=!1,Do=null,ne=null,Go=(n)=>{if(!n)return null;return{sessionId:n.id,phase:n.busy?"started":"completed"}},ee=(n)=>{o.parent.postMessage(n,"*")},Ho=()=>{if(L||o.parent===o||v.size===0||p?.features?.lateGenerateResults!==!0)return;ee({channel:b,v:I,type:"generate-late-listen"})},G=(n,i)=>{for(let f of n)try{f(i)}catch(S){console.error(S)}},$o=(n)=>{if(!(n instanceof MessageEvent))return;if(!t(n.source))return;let i=lo(n.data);if(!i)return;if(i.type==="workspace"){let S=J.get(i.payload.subscriptionId);if(S)G([S],i.payload.snapshot);return}if(i.type==="shells"){let S=k.get(i.payload.subscriptionId);if(S)G([S],i.payload.snapshot);return}if(i.type==="microphone-audio"){ne?.queue.push(i.payload.samples);return}if(i.type==="microphone-ended"){let S=ne;if(!S)return;ne=null,S.release(),G(S.endedListeners,i.payload.reason);return}if(i.type==="ready"){if(p=i.payload,Se=Go(i.payload.session),G(s,i.payload),G(l,i.payload.directory),G(a,i.payload.session),Se)G(c,Se);if(G(E,i.payload.connection),G(m,i.payload.settings),G(R,i.payload.item),i.payload.block)G(g,i.payload.block);Ho();return}if(i.type==="service-event"){G(T,i.payload);return}if(i.type==="generate-late"){if(v.size===0)se.push(i.payload);else G(v,i.payload);return}if(i.type==="directory"){if(p)p={...p,directory:i.payload.directory};G(l,i.payload.directory);return}if(i.type==="session"){if(p)p={...p,session:i.payload.session};if(!i.payload.session)Se=null;else if(Se?.sessionId!==i.payload.session.id)Se=Go(i.payload.session);G(a,i.payload.session);return}if(i.type==="session-lifecycle"){Se=i.payload,G(c,i.payload);return}if(i.type==="connection"){if(p)p={...p,connection:i.payload.connection};G(E,i.payload.connection);return}if(i.type==="settings"){if(p)p={...p,settings:i.payload.settings};G(m,i.payload.settings);return}if(i.type==="item"){if(p)p={...p,item:i.payload.item};G(R,i.payload.item);let S=n.ports[0];S?.postMessage(null),S?.close();return}if(i.type==="status-control-event"){G(A,i.payload);return}if(i.type==="popover-closed"){G(P,i.payload);return}if(i.type==="action"){let S=(y)=>{if(!L)ee({channel:b,v:I,type:"action-result",id:i.id,payload:y})},N=z;if(!N){S({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>N(i.payload)).then(()=>S({ok:!0}),(y)=>{let H=(y instanceof Error?y.message:String(y)).trim();S({ok:!1,error:(H||"Action failed.").slice(0,Je)})});return}if(i.type==="file-open"){let S=i.payload;if(C&&nn(C,S))return;C=S,G(q,i.payload);return}if(i.type==="file-saved"){G(de,i.payload.version);return}if(i.type==="file-snapshot"){let S=(H)=>{if(!L)ee({channel:b,v:I,type:"file-snapshot-result",id:i.id,payload:H})},N=(H)=>S({error:(H.trim()||"Could not read the edited file.").slice(0,Je)}),y=_;if(!y){N("This extension does not edit files.");return}Promise.resolve().then(()=>y(i.payload.purpose)).then((H)=>{if(Vt(H)>ct){N(`The file is over ${ct} ${"bytes"in H?"bytes":"characters"}.`);return}if(H.version.length>lt){N(`The snapshot version is over ${lt} characters.`);return}S({snapshot:"bytes"in H?{bytes:H.bytes,version:H.version}:{content:H.content,version:H.version}})},(H)=>N(H instanceof Error?H.message:String(H)));return}if(i.type==="resolve"){let S=(y)=>{ee({channel:b,v:I,type:"resolve-result",id:i.id,payload:y})},N=M;if(!N){S({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>N(i.payload)).then((y)=>S({item:y?Ce(y):null}),(y)=>{let H=(y instanceof Error?y.message:String(y)).trim();S({error:(H||"Command failed.").slice(0,Je)})});return}let f=V.get(i.id);if(!f)return;if(clearTimeout(f.timer),V.delete(i.id),i.ok){f.resolve(i.payload);return}f.reject(new O(i.code,i.error))};o.addEventListener("message",$o),ee({channel:b,v:I,type:"hello"});let Y=(n,i=r)=>{if(L||o.parent===o)return Promise.reject(new O("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((f,S)=>{let N=setTimeout(()=>{V.delete(n.id),S(new O("HOST_TIMEOUT","Host did not answer in time."))},i);V.set(n.id,{resolve:f,reject:S,timer:N}),ee(n)})},j=(n)=>Y(n).then(()=>{return}),K={channel:b,v:I},Ut=(n)=>{if(!L&&o.parent!==o)ee(n)},Xo=()=>Ut({...K,type:"file-save"}),Nt=()=>{if(!L&&o.parent!==o)ee({...K,type:"microphone-close",id:x(u)})},ir=async()=>{if(ne)throw new O("HOST_REJECTED","The microphone is already open in this frame.");if(p?.features?.microphone!==!0)throw new O("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let n=globalThis.AudioContext;if(typeof n!=="function")throw new O("UNSUPPORTED","This frame has no Web Audio.");let i=new n;if(i.sampleRate<Gt||i.sampleRate>Ht)throw i.close().catch(()=>{return}),new O("UNSUPPORTED",`Audio at ${i.sampleRate} Hz is not supported.`);let f=i.state==="suspended"?i.resume().catch(()=>{return}):void 0,S=Jo(Math.round(i.sampleRate/4)),N=i.createScriptProcessor(1024,1,1);N.onaudioprocess=(ie)=>S.pull(ie.outputBuffer.getChannelData(0));let y=i.createMediaStreamDestination();N.connect(y);let H=new Set,ye={queue:S,endedListeners:H,release:()=>{N.onaudioprocess=null,N.disconnect(),S.clear();for(let ie of y.stream.getTracks())ie.stop();i.close().catch(()=>{return})}};ne=ye;try{let ie=await Y({...K,type:"microphone-open",id:x(u),payload:{sampleRate:i.sampleRate}},$t);if(!ie||!("opened"in ie)||ie.opened!==!0)throw new O("HOST_REJECTED","Host did not open the microphone.");if(await f,ne!==ye)throw new O("DISCONNECTED","The microphone closed while it was opening.")}catch(ie){if(ne===ye)ne=null;throw ye.release(),Nt(),ie}return{stream:y.stream,close:()=>{if(ne!==ye)return;ne=null,ye.release(),Nt()},onEnded:(ie)=>(H.add(ie),()=>{H.delete(ie)})}},Vo=(n)=>{if(!Un(n)||!xr(n))return;n.preventDefault(),Xo()},Bo=(n)=>{if(!Un(n)||n.key!=="Escape"||p?.surface!=="popover"||!p.popover)return;n.preventDefault(),zo(p.popover.id,"escape").catch(()=>{return})},nt=()=>{let n=p?.surface==="popover"?p.popover:void 0;if(!n)return;let i=ze||je;if(Do===i)return;Do=i,jo(n.id,i).catch(()=>{return})},rt=()=>{if(p?.surface!=="popover"||ze)return;ze=!0,nt()},Fo=(n)=>{if(p?.surface!=="popover"||n.relatedTarget!==null||!ze)return;ze=!1,nt()},Ko=()=>{if(p?.surface!=="popover"||je)return;je=!0,nt()},Wo=()=>{if(p?.surface!=="popover"||!je)return;je=!1,nt()},ae=(n,i=1024)=>{if(!n.trim()||n.length>i)throw new O("HOST_REJECTED",`Identity must contain 1 to ${i} characters.`)},yt=async(n,i)=>{if(n.kind!=="projects")ae(n.projectId);let f=x(u);J.set(f,i);try{await j({...K,type:"workspace-subscribe",id:x(u),payload:{subscriptionId:f,query:n}})}catch(S){if(J.delete(f),!L)ee({...K,type:"workspace-unsubscribe",id:x(u),payload:{subscriptionId:f}});throw S}return()=>{if(!J.delete(f)||L)return;ee({...K,type:"workspace-unsubscribe",id:x(u),payload:{subscriptionId:f}})}},ar=async(n,i)=>{if(n.kind==="session")ae(n.sessionId);if(n.kind==="project")ae(n.projectId);let f=x(u);k.set(f,i);try{await j({...K,type:"shells-subscribe",id:x(u),payload:{subscriptionId:f,scope:n}})}catch(S){if(k.delete(f),!L)ee({...K,type:"shells-unsubscribe",id:x(u),payload:{subscriptionId:f}});throw S}return()=>{if(!k.delete(f)||L)return;ee({...K,type:"shells-unsubscribe",id:x(u),payload:{subscriptionId:f}})}},st=async(n)=>{if("key"in n&&(n.key.length===0||n.key.length>wt))throw new O("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(n.op==="set"&&!Le(n.value))throw new O("HOST_REJECTED","Storage values must be JSON.");if(n.op==="set"&&new TextEncoder().encode(JSON.stringify(n.value)).length>Dt)throw new O("HOST_REJECTED","Storage value exceeds 64 KiB.");if(n.scope==="device"&&p?.features?.deviceStorage!==!0)throw new O("UNSUPPORTED","This host does not support device storage.");let i=await Y({...K,type:"storage",id:x(u),payload:n});if(!i||!("storage"in i)||i.op!==n.op)throw new O("HOST_REJECTED","Host did not return storage data.");return i},zo=(n,i)=>p?.features?.popovers!==!0&&!(p?.surface==="popover"&&p.popover?.id===n)?Promise.reject(new O("UNSUPPORTED","This host does not support popovers.")):j({...K,type:"popover-close",id:x(u),payload:i?{id:n,reason:i}:{id:n}}),jo=(n,i)=>p?.features?.popovers!==!0&&!(p?.surface==="popover"&&p.popover?.id===n)?Promise.reject(new O("UNSUPPORTED","This host does not support popovers.")):j({...K,type:"popover-anchor",id:x(u),payload:{id:n,active:i}});return o.addEventListener("keydown",Bo,!0),o.addEventListener("pointerover",rt),o.addEventListener("pointermove",rt),o.addEventListener("pointerout",Fo),o.addEventListener("focus",Ko),o.addEventListener("blur",Wo),{onAction:(n)=>(z=n,()=>{if(z===n)z=null}),...Mn(Y,()=>x(u),ae,(n)=>Promise.reject(new O("HOST_REJECTED",n))),onProjects:(n)=>yt({kind:"projects"},(i)=>{if(i.kind==="projects")n(i)}),onWorktrees:(n,i)=>yt({kind:"worktrees",projectId:n},(f)=>{if(f.kind==="worktrees")i(f)}),onSessions:(n,i)=>yt({kind:"sessions",projectId:n},(f)=>{if(f.kind==="sessions")i(f)}),onRunningShells:(n,i)=>ar(n,i),readShellOutput:async(n,i)=>{ae(n,it);let f=i?.cursor;if(f!==void 0&&(!Number.isInteger(f)||f<0))throw new O("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let S=i?.tailBytes;if(S!==void 0&&(!Number.isInteger(S)||S<1||S>at))throw new O("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${at}.`);let y=await Y({...K,type:"shell-output",id:x(u),payload:{shellId:n,cursor:f,tailBytes:S}});if(!y||typeof y.output!=="string"||!Number.isFinite(y.cursor))throw new O("HOST_REJECTED","Host did not return shell output.");return y},stopShell:async(n)=>{if(ae(n,it),(await Y({...K,type:"shell-stop",id:x(u),payload:{shellId:n}}))?.stopped!==!0)throw new O("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(n,i)=>{ae(n),await j({...K,type:"open-session",id:x(u),payload:{sessionId:n,messageId:i?.messageId}})},storage:{get:async(n,i)=>{let f=Ot(i),S={op:"get",key:n};if(f)S.scope=f;let N=await st(S);return N.op==="get"&&N.found?N.value:void 0},set:async(n,i,f)=>{let S=Ot(f),N={op:"set",key:n,value:i};if(S)N.scope=S;await st(N)},delete:async(n,i)=>{let f=Ot(i),S={op:"delete",key:n};if(f)S.scope=f;await st(S)},keys:async(n)=>{let i=Ot(n),f={op:"keys"};if(i)f.scope=i;let S=await st(f);if(S.op!=="keys")throw new O("HOST_REJECTED","Expected storage keys.");return S.keys}},onReady:(n)=>{if(s.add(n),p)n(p);return()=>{s.delete(n)}},onDirectory:(n)=>{if(l.add(n),p)n(p.directory);return()=>{l.delete(n)}},onSession:(n)=>{if(a.add(n),p)n(p.session);return()=>{a.delete(n)}},onSessionLifecycle:(n)=>{if(c.add(n),Se)n(Se);return()=>{c.delete(n)}},onConnection:(n)=>{if(E.add(n),p)n(p.connection);return()=>{E.delete(n)}},onSettings:(n)=>{if(m.add(n),p)n(p.settings);return()=>{m.delete(n)}},onItem:(n)=>{if(R.add(n),p)n(p.item);return()=>{R.delete(n)}},onBlock:(n)=>{if(g.add(n),p?.block)n(p.block);return()=>{g.delete(n)}},onServiceEvent:(n)=>(T.add(n),()=>{T.delete(n)}),onStatusControl:(n)=>(A.add(n),()=>{A.delete(n)}),onPopoverClosed:(n)=>(P.add(n),()=>{P.delete(n)}),setStatusControls:(n)=>{if(p?.features?.statusControls!==!0)return Promise.reject(new O("UNSUPPORTED","This host does not support status controls."));if(!en(n))return Promise.reject(new O("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return j({...K,type:"status-controls",id:x(u),payload:{controls:n}})},openPopover:(n)=>{if(p?.features?.popovers!==!0)return Promise.reject(new O("UNSUPPORTED","This host does not support popovers."));if(!Ft(n))return Promise.reject(new O("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return j({...K,type:"popover-open",id:x(u),payload:n})},closePopover:zo,setPopoverAnchorActive:jo,onResolve:(n)=>(M=n,()=>{if(M===n)M=null}),toast:(n)=>{let i=n.message.trim();if(!i||i.length>dt)return Promise.reject(new O("HOST_REJECTED",`Toast message must contain 1 to ${dt} characters.`));if(n.copy&&n.copy!==!0&&(!n.copy.text.length||n.copy.text.length>ut))return Promise.reject(new O("HOST_REJECTED",`Toast copy text must contain 1 to ${ut} characters.`));return j({channel:b,v:I,type:"toast",id:x(u),payload:{...n,message:i}})},openUrl:(n)=>j({channel:b,v:I,type:"open-url",id:x(u),payload:{url:n}}),...dn(j,()=>x(u),(n)=>Promise.reject(new O("HOST_REJECTED",n))),answerBlock:(n)=>j({channel:b,v:I,type:"block-answer",id:x(u),payload:{text:n.trim().slice(0,zt)}}),writeClipboard:(n)=>j({channel:b,v:I,type:"clipboard-write",id:x(u),payload:{text:n}}),compose:(n)=>j({channel:b,v:I,type:"compose",id:x(u),payload:n}),attach:(n)=>j({channel:b,v:I,type:"attach",id:x(u),payload:Ce(n)}),startSession:async(n)=>{if(n.projectId!==void 0)ae(n.projectId);let i=n.worktree;if(i&&i!==!0)if(i.kind==="existing")ae(i.directory);else{if(i.name!==void 0)ae(i.name,200);if(i.baseBranch!==void 0)ae(i.baseBranch,200)}let f=await Y({channel:b,v:I,type:"start-session",id:x(u),payload:qt(n)},e.requestTimeoutMs??180000);if(!jt(f))throw new O("HOST_REJECTED","Host did not return a session.");return f},prompt:(n)=>Y({channel:b,v:I,type:"prompt",id:x(u),payload:eo(n)}).then((i)=>{if(!Jt(i))throw new O("HOST_REJECTED","Host did not return a prompt result.");return i}),...kn(j,()=>x(u),(n,i)=>Promise.reject(new O(n,i)),()=>p?.features?.sessionLinks===!0),close:()=>j({channel:b,v:I,type:"close",id:x(u)}),oauthStart:()=>j({channel:b,v:I,type:"oauth-start",id:x(u)}),oauthDisconnect:()=>j({channel:b,v:I,type:"oauth-disconnect",id:x(u)}),request:(n)=>(ft(n.path)?Y({channel:b,v:I,type:"request",id:x(u),payload:n}):Nn()).then((i)=>{if(!mt(i))throw new O("HOST_REJECTED","Host request result was empty.");return i}),serviceRequest:(n)=>(ft(n.path)?Y({channel:b,v:I,type:"service-request",id:x(u),payload:n}):Nn()).then((i)=>{if(!mt(i))throw new O("HOST_REJECTED","Host service request result was empty.");return i}),serviceStatus:()=>Y({channel:b,v:I,type:"service-status",id:x(u)}).then((n)=>{if(!no(n))throw new O("HOST_REJECTED","Host did not return service status.");return n}),readFile:(n)=>(Pe(n)?Y({channel:b,v:I,type:"file-read",id:x(u),payload:{path:n}}):At()).then((i)=>{if(!ro(i))throw new O("HOST_REJECTED","Host did not return file content.");return i}),writeFile:(n,i)=>{if(!Pe(n))return At();if(i.length>_t)return Promise.reject(new O("FILE_TOO_LARGE",`Content is over ${_t} characters.`));return Y({channel:b,v:I,type:"file-write",id:x(u),payload:{path:n,content:i}}).then((f)=>{if(!so(f))throw new O("HOST_REJECTED","Host did not confirm the write.");return f})},listDir:(n)=>(Pe(n)?Y({channel:b,v:I,type:"file-list",id:x(u),payload:{path:n}}):At()).then((i)=>{if(!io(i))throw new O("HOST_REJECTED","Host did not return directory entries.");return i}),stat:(n)=>(Pe(n)?Y({channel:b,v:I,type:"file-stat",id:x(u),payload:{path:n}}):At()).then((i)=>{if(!ao(i))throw new O("HOST_REJECTED","Host did not return file status.");return i}),generate:(n)=>{let i=n.prompt.trim(),f=n.system?.trim();if(i.length===0||i.length>St)return Promise.reject(new O("HOST_REJECTED",`Prompt must be 1 to ${St} characters.`));if(f!==void 0&&(f.length===0||f.length>Tt))return Promise.reject(new O("HOST_REJECTED",`System prompt must be 1 to ${Tt} characters.`));let S=n.maxOutputTokens===void 0?void 0:Math.min(Qt,Math.max(1,Math.floor(n.maxOutputTokens)));if(S!==void 0&&!Number.isFinite(S))return Promise.reject(new O("HOST_REJECTED","maxOutputTokens must be a number."));let N={prompt:i};if(f!==void 0)N.system=f;if(S!==void 0)N.maxOutputTokens=S;return Y({channel:b,v:I,type:"generate",id:x(u),payload:N},e.requestTimeoutMs??Zt).then((y)=>{if(!co(y))throw new O("HOST_REJECTED","Host did not return generated text.");return y})},onLateGenerateResult:(n)=>{v.add(n);for(let i of se.splice(0))G([n],i);return Ho(),()=>{v.delete(n)}},openMicrophone:ir,setBadge:(n)=>j({channel:b,v:I,type:"badge",id:x(u),payload:{count:to(n)}}),setHeight:(n)=>j({channel:b,v:I,type:"resize",id:x(u),payload:{height:oo(n)}}),onFileOpen:(n)=>{if(q.add(n),!U)U=!0,o.addEventListener("keydown",Vo,!0);if(C)n(C);return()=>{q.delete(n)}},onFileSnapshot:(n)=>(_=n,()=>{if(_===n)_=null}),onFileSaved:(n)=>(de.add(n),()=>{de.delete(n)}),reportFileChange:(n)=>Ut({...K,type:"file-change",payload:{dirty:n.dirty,edited:n.edited}}),requestFileSave:Xo,reportFileUnsupported:()=>Ut({...K,type:"file-unsupported"}),dispose:()=>{for(let n of J.keys())ee({...K,type:"workspace-unsubscribe",id:x(u),payload:{subscriptionId:n}});J.clear();for(let n of k.keys())ee({...K,type:"shells-unsubscribe",id:x(u),payload:{subscriptionId:n}});if(k.clear(),ne)Nt(),ne.release(),ne=null;if(L=!0,M=null,z=null,_=null,q.clear(),de.clear(),U)o.removeEventListener("keydown",Vo,!0);o.removeEventListener("message",$o),o.removeEventListener("keydown",Bo,!0),o.removeEventListener("pointerover",rt),o.removeEventListener("pointermove",rt),o.removeEventListener("pointerout",Fo),o.removeEventListener("focus",Ko),o.removeEventListener("blur",Wo);for(let n of V.values())clearTimeout(n.timer),n.reject(new O("HOST_UNAVAILABLE","Host client was disposed."));V.clear(),s.clear(),l.clear(),a.clear(),c.clear(),E.clear(),m.clear(),R.clear(),g.clear(),T.clear(),A.clear(),P.clear(),v.clear(),se.length=0}}};var yn=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var $s=new Set(yn);var Ln=["none","agent","user"];var Vs=new Set(Ln);var br=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Ir=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Pn=(e,o)=>{o.style.colorScheme=e.mode;for(let[t,r]of br)o.style.setProperty(t,e.tokens[r]);for(let[t,r,s]of Ir){let l=e.tokens[s]??"";o.style.setProperty(t,l),o.style.setProperty(r,l)}o.style.setProperty("font-family",e.tokens.font),o.style.setProperty("font-size",e.tokens.fontSize??"0.875rem"),o.style.setProperty("line-height","1.45"),o.style.setProperty("color",e.tokens.foreground)},po=(e,o)=>{if(Pn(e.theme,o),o.dataset)o.dataset.ocSurface=e.surface,o.dataset.ocTheme=e.theme.mode};var Cr={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},X=(e,o)=>`var(--${e}, var(--oc-${Cr[e]}, ${o}))`,fe=X("surface-background","transparent"),Rt=X("surface-elevated","transparent"),we=X("surface-elevated-foreground","inherit"),re=X("surface-foreground","inherit"),B=X("surface-muted-foreground","gray"),kr=X("surface-muted","transparent"),ke=X("interactive-border","currentColor"),te=X("interactive-hover","transparent"),ve=X("interactive-active","transparent"),Eo=X("interactive-selection","transparent"),_o=X("interactive-selection-foreground","inherit"),Te=X("primary","currentColor"),So=X("primary-text","inherit"),To=X("error-text","inherit"),vr=X("font-sans","inherit"),fo=X("font-mono","monospace"),Hn=X("radius","9px"),mo=`calc(${Hn} - 2px)`,wn=`calc(${Hn} - 4px)`,F=(e,o,t="transparent")=>`color-mix(in srgb, ${e} ${o}%, ${t})`,Dn=`background-image: linear-gradient(${te}, ${te});`,Ao=(e,o="0.5px")=>`box-shadow: inset 0 0 0 ${o} ${e}, var(--oc-sdk-field-lift);`,Oo="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",Gn="box-shadow: var(--oc-sdk-lit);",ho=`inset 0 0.5px 0 0 ${F(re,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,Mr=`
:root {
  --oc-sdk-edge: ${F(re,16)};
  --oc-sdk-field-bg: ${Rt};
  --oc-sdk-raised-bg: ${fe};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${F(re,14)};
  --oc-sdk-field-bg: ${F(fe,50,Rt)};
  --oc-sdk-raised-bg: ${Rt};
  --oc-sdk-field-lift: ${ho};
  --oc-sdk-raised-lift: ${ho};
  --oc-sdk-lit: ${ho};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,ht=(e)=>{let o=X(`status-${e}`,"currentColor");return`
.oc-sdk[data-tone="${e}"], .oc-sdk [data-tone="${e}"] { --oc-sdk-tone: ${o}; --oc-sdk-tone-text: ${X(`${e}-text`,"inherit")}; }`},d=(e)=>`calc(${e}rem / 14)`,Ur=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { display: inline-flex; align-items: center; justify-content: center; gap: ${d(8)}; height: ${d(32)}; padding: 0 ${d(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${d(6)}; height: ${d(28)}; padding: 0 ${d(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${d(4)}; height: ${d(24)}; padding: 0 ${d(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn > .oc-sdk-spinner-ring { width: ${d(14)}; height: ${d(14)}; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${d(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${d(32)}; padding: 0 ${d(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${d(8)} ${d(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-left: ${d(34)}; padding-right: ${d(34)}; }
.oc-sdk-search-icon { position: absolute; left: ${d(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; right: ${d(6)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${d(24)}; height: ${d(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${d(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${d(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${d(28)}; padding: 0 ${d(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: left; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; gap: ${d(2)}; min-width: ${d(160)}; max-width: calc(100vw - ${d(16)}); max-height: min(${d(320)}, calc(100vh - ${d(16)})); overflow: auto; padding: ${d(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${d(2)} ${d(2)} ${d(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${d(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${d(8)}; width: 100%; padding: ${d(6)} ${d(8)}; font-size: 0.8125rem; text-align: left; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${d(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${d(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${d(8)}; width: 100%; text-align: left; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${d(14)}; height: ${d(14)}; margin-top: ${d(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${d(36)}; height: ${d(20)}; --oc-sdk-thumb-travel: ${d(16)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${d(2)}; left: ${d(2)}; width: ${d(16)}; height: ${d(16)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { display: inline-flex; gap: ${d(2)}; padding: ${d(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${d(6)}; height: ${d(28)}; padding: 0 ${d(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${d(1)} ${d(6)}; font-size: ${d(11)}; font-weight: 500; line-height: ${d(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${d(8)}; width: 100%; padding: ${d(6)} ${d(8)}; text-align: left; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${d(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${d(16)} ${d(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${d(4)}; padding: ${d(40)} ${d(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${d(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${d(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${d(16)}; height: ${d(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${d(12)}; height: ${d(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${d(12)}; padding: ${d(8)} ${d(12)}; border: 1px solid transparent; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${d(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${d(8)}; width: 100%; margin: ${d(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { margin: ${d(4)} 0; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${d(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${d(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${d(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${d(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${d(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${d(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${d(36)}; height: ${d(36)}; right: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${d(44)}; }
  .oc-sdk-check { min-height: ${d(36)}; padding: ${d(8)} 0; }
}
`,$n=`${Mr}
.oc-sdk { color: ${re}; font-family: ${vr}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${Dn} }
.oc-sdk-mono { font-family: ${fo}; }
.oc-sdk-muted { color: ${B}; }
${ht("success")}${ht("warning")}${ht("error")}${ht("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${Te}; --oc-sdk-tone-text: ${So}; }

.oc-sdk-btn { border-radius: ${mo}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${wn}; }
.oc-sdk-btn[data-variant="default"] { color: ${So}; background: ${F(Te,10,fe)}; border-color: ${F(Te,12)}; ${Gn} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${F(Te,16,fe)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${F(Te,22,fe)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${kr}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${te}, ${te}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${ve}, ${ve}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${we}; ${Oo} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${te}, ${te}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${ve}, ${ve}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${te}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${ve}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${X("status-error","red")}; color: ${To}; background: ${F("var(--oc-sdk-tone)",7,fe)}; border-color: ${F("var(--oc-sdk-tone)",12)}; ${Gn} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${F("var(--oc-sdk-tone)",9,fe)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${F("var(--oc-sdk-tone)",11,fe)}; box-shadow: none; }

.oc-sdk-field-note { color: ${B}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${To}; }
.oc-sdk-input { border-radius: ${mo}; background: var(--oc-sdk-field-bg); color: ${we}; ${Ao("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${B}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${te}, ${te}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Ao(F(re,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Ao(X("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${fo}; }

.oc-sdk-search-icon { color: ${B}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${Te}; }
.oc-sdk-search-clear { border-radius: ${wn}; color: ${B}; }
.oc-sdk-search-clear:hover { background: ${te}; color: ${re}; }

.oc-sdk-trigger { border-radius: ${mo}; background: var(--oc-sdk-raised-bg); color: ${we}; ${Oo} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${te}, ${te}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${ve}, ${ve}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${B}; }
.oc-sdk-trigger-chevron { color: ${B}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${we}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${Rt}; background-clip: padding-box; color: ${we}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${te}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${Eo}; color: ${_o}; }
.oc-sdk-option-check { color: ${re}; }
.oc-sdk-option[data-destructive="true"] { color: ${To}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${F(X("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${B}; }
.oc-sdk-popup-empty { color: ${B}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${ke}; border-radius: 4px; color: ${re}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${F(re,60,ke)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${ke}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${fe}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${Te}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${Dn} }
.oc-sdk-check-desc { color: ${B}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${F(re,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${B}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${re}; }
.oc-sdk-tab[aria-selected="true"] { color: ${_o}; background: ${Eo}; border-color: ${ke}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${we}; background: var(--oc-sdk-raised-bg); ${Oo} }
.oc-sdk-tab-count { color: ${B}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${F(re,6)}; color: ${B}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${F("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${te}; }
.oc-sdk-row[aria-selected="true"] { background: ${Eo}; color: ${_o}; }
.oc-sdk-row-lead { font-family: ${fo}; color: ${B}; }
.oc-sdk-row-sub { color: ${B}; }
.oc-sdk-row-meta { color: ${B}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${B}; }

.oc-sdk-empty-body { color: ${B}; }

.oc-sdk-spinner { color: ${B}; }
.oc-sdk-spinner-ring { border-color: ${ke}; border-top-color: ${Te}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${F("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${B}; }

.oc-sdk-separator { color: ${B}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${F(ke,40)}; }

.oc-sdk-progress-label { color: ${B}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${F(re,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${Te}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${X("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${X("success-text","inherit")}; }

.oc-sdk-text a { color: ${So}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${F(ke,60)}; }
`,w=`
${Lt}
${Ur}
${$n}`;var Xn="oc-sdk-ui-style",Re=(e)=>{while(e.firstChild)e.removeChild(e.firstChild)},D=(e)=>{let o=document.getElementById(Xn);if(o instanceof HTMLStyleElement){if(o.textContent!==e)o.textContent=e;return}Pt(document);let t=document.createElement("style");t.id=Xn,t.textContent=e,document.head.appendChild(t)},h=(e,o)=>{let t=document.createElement(e);if(o)t.className=o;return t},oe=(e)=>{let o=h("button",e);return o.type="button",o},W=(e,o)=>{let t=o??"";if(e.textContent!==t)e.textContent=t},ce=(e,o,t)=>{if(t===void 0||t===null||t==="")e.removeAttribute(o);else if(e.getAttribute(o)!==t)e.setAttribute(o,t)},Vn=(e,o)=>{let t=(r)=>{if(r.target instanceof Node&&e.contains(r.target))return;o()};return document.addEventListener("pointerdown",t,!0),()=>{document.removeEventListener("pointerdown",t,!0)}};var Nr=()=>{let e=document.createElement("span");return e.className="oc-sdk-spinner-ring",e.setAttribute("aria-hidden","true"),e},ue=(e,o)=>{D(w);let t=o,r=oe("oc-sdk oc-sdk-btn"),s=Nr(),l=document.createElement("span");r.append(l),e.append(r);let a=()=>{if(r.dataset.variant=t.variant??"default",r.dataset.size=t.size??"default",r.disabled=Boolean(t.disabled)||Boolean(t.loading),r.dataset.loading=t.loading?"true":"false",r.setAttribute("aria-busy",t.loading?"true":"false"),t.loading&&s.parentNode!==r)r.prepend(s);else if(!t.loading&&s.parentNode===r)s.remove();W(l,t.label)},c=()=>{if(t.disabled||t.loading)return;t.onClick()};return r.addEventListener("click",c),a(),{update:(E)=>{t={...t,...E},a()},dispose:()=>{r.removeEventListener("click",c),r.remove()}}};var Bn="http://www.w3.org/2000/svg",yr={search:"M18.031 16.617l4.283 4.282-1.415 1.415-4.282-4.283A8.96 8.96 0 0 1 11 20c-4.968 0-9-4.032-9-9s4.032-9 9-9 9 4.032 9 9a8.96 8.96 0 0 1-1.969 5.617zm-2.006-.742A6.977 6.977 0 0 0 18 11c0-3.868-3.133-7-7-7-3.868 0-7 3.132-7 7 0 3.867 3.132 7 7 7a6.977 6.977 0 0 0 4.875-1.975l.15-.15z",chevron:"M12 13.172l4.95-4.95 1.414 1.414L12 16 5.636 9.636 7.05 8.222z",check:"M10 15.172l9.192-9.193 1.415 1.414L10 18l-6.364-6.364 1.414-1.414z",close:"M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95L7.05 5.636z"},pe=(e,o,t)=>{let r=document.createElementNS(Bn,"svg");if(r.setAttribute("viewBox","0 0 24 24"),r.setAttribute("width",String(o)),r.setAttribute("height",String(o)),r.style.width=d(o),r.style.height=d(o),r.setAttribute("aria-hidden","true"),r.setAttribute("fill","currentColor"),t)r.setAttribute("class",t);let s=document.createElementNS(Bn,"path");return s.setAttribute("d",yr[e]),r.append(s),r};var Ro=(e,o)=>{D(w);let t=o,r=h("div","oc-sdk oc-sdk-search"),s=h("input","oc-sdk-input");s.type="text",s.spellcheck=!1,s.autocomplete="off",s.setAttribute("role","searchbox");let l=oe("oc-sdk-search-clear");l.append(pe("close",14)),l.tabIndex=-1,r.append(pe("search",16,"oc-sdk-search-icon"),s,l),e.append(r);let a=()=>{let R=t.placeholder??"Search";if(ce(s,"placeholder",R),s.setAttribute("aria-label",t.label??R),l.setAttribute("aria-label","Clear search"),s.value!==t.value)s.value=t.value;r.dataset.active=t.value.trim()===""?"false":"true"},c=()=>{if(t.value!=="")t.onChange("");s.focus()},E=()=>{t.onChange(s.value)},m=(R)=>{if(R.key==="Escape"&&s.value!=="")R.preventDefault(),c()};if(s.addEventListener("input",E),s.addEventListener("keydown",m),l.addEventListener("click",c),a(),t.autofocus)s.focus();return{update:(R)=>{t={...t,...R},a()},dispose:()=>{s.removeEventListener("input",E),s.removeEventListener("keydown",m),l.removeEventListener("click",c),r.remove()}}};var me=(e,o="vertical")=>{let[t,r]=o==="vertical"?["ArrowDown","ArrowUp"]:["ArrowRight","ArrowLeft"];if(e.key===t||e.ctrlKey&&e.key.toLowerCase()==="n")return"next";if(e.key===r||e.ctrlKey&&e.key.toLowerCase()==="p")return"previous";if(e.key==="Home")return"first";if(e.key==="End")return"last";return null},ge=(e,o,t)=>{let r=e.filter((E)=>!E.disabled);if(r.length===0)return null;let s=r[0],l=r[r.length-1];if(t==="first"||!s||!l)return s?.id??null;if(t==="last")return l.id;let a=r.findIndex((E)=>E.id===o);if(a===-1)return t==="next"?s.id:l.id;return r[Math.min(r.length-1,Math.max(0,a+(t==="next"?1:-1)))]?.id??null};var Fn=(e,o)=>`${e}-${o??""}`,go=(e,o,t,r)=>{let s=oe("oc-sdk-option");if(s.id=Fn(e,t.id),s.setAttribute("role",o),s.tabIndex=-1,s.disabled=Boolean(t.disabled),o==="option")s.setAttribute("aria-selected",t.selected?"true":"false");s.dataset.destructive=t.destructive?"true":"false";let l=h("span","oc-sdk-option-label");if(l.textContent=t.label,s.append(l),t.hint){let a=h("span","oc-sdk-option-hint");a.textContent=t.hint,s.append(a)}if(o==="option"){s.dataset.mark="check";let a=h("span","oc-sdk-option-check");a.append(pe("check",14)),s.append(a)}return s.addEventListener("pointerenter",r.hover),s.addEventListener("click",r.pick),s},xo=(e,o,t,r)=>{let s=Fn(t,r);for(let l of Array.from(e.children))if(l instanceof HTMLElement&&l.classList.contains("oc-sdk-option"))l.dataset.active=l.id===s?"true":"false";ce(o,"aria-activedescendant",r?s:null),e.querySelector('[data-active="true"]')?.scrollIntoView({block:"nearest"})};var Lr=(e,o)=>{let t=o.getBoundingClientRect();e.style.minWidth=`${Math.round(t.width)}px`,e.style.left=`${Math.round(t.left)}px`,e.style.top=`${Math.round(t.bottom+4)}px`;let r=e.offsetHeight,s=window.innerHeight-t.bottom-8;if(r>s&&t.top-8>s)e.style.top=`${Math.max(8,Math.round(t.top-4-r))}px`;let l=t.left+e.offsetWidth-window.innerWidth+8;if(l>0)e.style.left=`${Math.max(8,Math.round(t.left-l))}px`},bo=(e,o,t,r)=>{e.append(t),Lr(t,o);let s=Vn(e,r),l=()=>{r()},a=(c)=>{if(c.target instanceof Node&&t.contains(c.target))return;r()};return window.addEventListener("resize",l),window.addEventListener("scroll",a,!0),()=>{s(),window.removeEventListener("resize",l),window.removeEventListener("scroll",a,!0),t.remove()}};var Kn=(e,o)=>{let t=o.trim().toLowerCase();if(!t)return[...e];return e.filter((r)=>r.label.toLowerCase().includes(t)||r.id.toLowerCase().includes(t))},Pr=0,gt=(e,o)=>{D(w);let t=o,r=`oc-sdk-select-${Pr+=1}`,s=h("div","oc-sdk oc-sdk-select"),l=h("span","oc-sdk-field-label");l.id=`${r}-label`;let a=oe("oc-sdk-trigger");a.setAttribute("aria-haspopup","listbox"),a.setAttribute("aria-labelledby",l.id);let c=h("span","oc-sdk-trigger-value");a.append(c,pe("chevron",14,"oc-sdk-trigger-chevron")),s.append(l,a),e.append(s);let E="",m=null,R=null,g=h("div","oc-sdk oc-sdk-popup"),T=h("div","oc-sdk-popup-search"),A=h("input","oc-sdk-input");A.type="text",A.autocomplete="off",T.append(A);let P=h("div");P.setAttribute("role","listbox"),P.tabIndex=-1,g.append(P);let v=()=>Kn(t.options,t.searchable?E:""),se=()=>t.searchable?A:P,M=(u)=>{m=u,xo(P,se(),r,u)},z=()=>{Re(P);let u=v();if(u.length===0){let p=h("div","oc-sdk-popup-empty");p.textContent="No matches",P.append(p)}for(let p of u)P.append(go(r,"option",{...p,selected:p.id===t.value},{hover:()=>M(p.id),pick:()=>_(p.id)}));M(u.some((p)=>p.id===m)?m:u[0]?.id??null)},q=()=>{let u=R;R=null,u?.(),E="",A.value="",a.setAttribute("aria-expanded","false")},de=()=>{if(R||t.disabled)return;if(m=t.value,A.placeholder=t.searchPlaceholder??"Search",t.searchable)g.prepend(T);else T.remove();z(),R=bo(s,a,g,q),a.setAttribute("aria-expanded","true"),se().focus()},_=(u)=>{if(q(),a.focus(),u!==t.value)t.onChange(u)},C=()=>{if(R)q();else de()},U=(u)=>{if(!R&&me(u))u.preventDefault(),de()},V=(u)=>{let p=me(u);if(p)u.preventDefault(),M(ge(v(),m,p));else if(u.key==="Enter"){if(u.preventDefault(),m)_(m)}else if(u.key==="Escape")u.preventDefault(),q(),a.focus();else if(t.searchable&&u.target!==A&&u.key.length===1&&!u.ctrlKey&&!u.metaKey)A.focus()},J=()=>{E=A.value,z()},k=(u)=>{if(R&&!(u.relatedTarget instanceof Node&&s.contains(u.relatedTarget)))q()},L=()=>{W(l,t.label),l.hidden=!t.label;let u=t.options.find((p)=>p.id===t.value);if(W(c,u?.label??t.placeholder??"Select"),c.dataset.empty=u?"false":"true",a.disabled=Boolean(t.disabled),R)z()};return a.addEventListener("click",C),a.addEventListener("keydown",U),g.addEventListener("keydown",V),A.addEventListener("input",J),s.addEventListener("focusout",k),L(),{update:(u)=>{t={...t,...u},L()},dispose:()=>{q(),a.removeEventListener("click",C),a.removeEventListener("keydown",U),g.removeEventListener("keydown",V),A.removeEventListener("input",J),s.removeEventListener("focusout",k),s.remove()}}};var wr=(e,o,t)=>{D(w);let r=o,s=oe("oc-sdk oc-sdk-check");s.setAttribute("role",t);let l=h("span",t==="switch"?"oc-sdk-check-thumb":"oc-sdk-check-box");if(t==="checkbox")l.append(pe("check",12));let a=h("span","oc-sdk-check-text"),c=h("span","oc-sdk-check-label"),E=h("span","oc-sdk-check-desc");a.append(c,E),s.append(l,a),e.append(s);let m=()=>{s.setAttribute("aria-checked",r.checked?"true":"false"),s.disabled=Boolean(r.disabled),W(c,r.label),W(E,r.description),E.hidden=!r.description},R=()=>{if(!r.disabled)r.onChange(!r.checked)};return s.addEventListener("click",R),m(),{update:(g)=>{r={...r,...g},m()},dispose:()=>{s.removeEventListener("click",R),s.remove()}}};var xt=(e,o)=>wr(e,o,"switch");var Io=(e,o)=>{D(w);let t=o,r=h("div","oc-sdk oc-sdk-tabs");r.setAttribute("role","tablist"),e.append(r);let s=()=>{Re(r),r.dataset.track=t.trackBackground?"true":"false";for(let a of t.items){let c=oe("oc-sdk-tab");c.setAttribute("role","tab");let E=a.id===t.activeId;c.setAttribute("aria-selected",E?"true":"false"),c.tabIndex=E?0:-1,c.dataset.id=a.id;let m=h("span");if(m.textContent=a.label,c.append(m),a.count!==void 0){let R=h("span","oc-sdk-tab-count");R.textContent=String(a.count),c.append(R)}c.addEventListener("click",()=>{if(a.id!==t.activeId)t.onChange(a.id)}),r.append(c)}},l=(a)=>{let c=me(a,"horizontal");if(!c)return;let E=ge(t.items,t.activeId,c);if(E&&E!==t.activeId){a.preventDefault(),t.onChange(E);let m=r.querySelector(`[data-id="${CSS.escape(E)}"]`);if(m instanceof HTMLElement)m.focus()}};return r.addEventListener("keydown",l),s(),{update:(a)=>{t={...t,...a},s()},dispose:()=>{r.removeEventListener("keydown",l),r.remove()}}};var bt=(e,o)=>{ce(e,"data-tone",o&&o!=="neutral"?o:null)},le=(e,o)=>{D(w);let t=o,r=h("span","oc-sdk oc-sdk-badge");e.append(r);let s=()=>{W(r,t.label),bt(r,t.tone)};return s(),{update:(l)=>{t={...t,...l},s()},dispose:()=>{r.remove()}}};var Dr=0,Co=(e,o)=>{D(w);let t=o,r=`oc-sdk-list-${Dr+=1}`,s=h("div","oc-sdk oc-sdk-list");s.setAttribute("role","listbox"),s.tabIndex=0,e.append(s);let l=null,a=(g)=>`${r}-${g}`,c=(g)=>{l=g;for(let T of Array.from(s.children))if(T instanceof HTMLElement)T.dataset.active=T.id===a(g??"")?"true":"false";ce(s,"aria-activedescendant",g?a(g):null),s.querySelector('[data-active="true"]')?.scrollIntoView({block:"nearest"})},E=(g,T)=>{let A=h("span",g);return A.textContent=T,A},m=()=>{if(Re(s),ce(s,"aria-label",t.ariaLabel),t.items.length===0){s.append(E("oc-sdk-list-empty",t.emptyText??"Nothing here")),c(null);return}for(let T of t.items){let A=oe("oc-sdk-row");if(A.id=a(T.id),A.setAttribute("role","option"),A.setAttribute("aria-selected",T.id===t.selectedId?"true":"false"),A.disabled=Boolean(T.disabled),A.tabIndex=-1,T.leading)A.append(E("oc-sdk-row-lead",T.leading));let P=h("span","oc-sdk-row-main");if(P.append(E("oc-sdk-row-title",T.title)),T.subtitle)P.append(E("oc-sdk-row-sub",T.subtitle));if(A.append(P),T.badge){let v=E("oc-sdk-badge",T.badge.label);bt(v,T.badge.tone),A.append(v)}if(T.meta)A.append(E("oc-sdk-row-meta",T.meta));A.addEventListener("click",()=>t.onSelect(T.id)),s.append(A)}let g=t.items.some((T)=>T.id===l&&!T.disabled);c(g?l:t.selectedId??null)},R=(g)=>{let T=me(g);if(T){g.preventDefault(),c(ge(t.items,l,T));return}if((g.key==="Enter"||g.key===" ")&&l)g.preventDefault(),t.onSelect(l)};return s.addEventListener("keydown",R),m(),{update:(g)=>{t={...t,...g},m()},dispose:()=>{s.removeEventListener("keydown",R),s.remove()}}};var ko=(e,o)=>{D(w);let t=o,r=h("div","oc-sdk oc-sdk-empty"),s=h("h2","oc-sdk-empty-title"),l=h("p","oc-sdk-empty-body"),a=h("div","oc-sdk-empty-action");r.append(s,l,a),e.append(r);let c=null,E=()=>{if(W(s,t.title),W(l,t.body),l.hidden=!t.body,a.hidden=!t.action,!t.action){c?.dispose(),c=null;return}let m={label:t.action.label,onClick:t.action.onClick};if(c)c.update(m);else c=ue(a,{...m,variant:"outline",size:"sm"})};return E(),{update:(m)=>{t={...t,...m},E()},dispose:()=>{c?.dispose(),c=null,r.remove()}}};var Ye=(e,o)=>{D(w);let t=o,r=h("div","oc-sdk oc-sdk-banner"),s=h("div","oc-sdk-banner-text"),l=h("div","oc-sdk-banner-title"),a=h("div","oc-sdk-banner-body"),c=h("div","oc-sdk-banner-action");s.append(l,a),r.append(s,c),e.append(r);let E=null,m=()=>{if(r.dataset.tone=t.tone,r.setAttribute("role",t.tone==="error"||t.tone==="warning"?"alert":"status"),W(l,t.title),W(a,t.body),a.hidden=!t.body,c.hidden=!t.action,!t.action){E?.dispose(),E=null;return}let R={label:t.action.label,onClick:t.action.onClick};if(E)E.update(R);else E=ue(c,{...R,variant:"outline",size:"xs"})};return m(),{update:(R)=>{t={...t,...R},m()},dispose:()=>{E?.dispose(),E=null,r.remove()}}};var vo=(e,o={})=>{D(w);let t=o,r=h("div","oc-sdk oc-sdk-separator");r.setAttribute("role","separator");let s=h("span");r.append(s),e.append(r);let l=()=>{W(s,t.label),s.hidden=!t.label,r.dataset.labeled=t.label?"true":"false"};return l(),{update:(a)=>{t={...t,...a},l()},dispose:()=>{r.remove()}}};var Gr=`
*, *::before, *::after {
  box-sizing: border-box;
}
[hidden] {
  display: none !important;
}
html, body {
  margin: 0;
  padding: 0;
  overflow-x: hidden;
  background: var(--surface-background, var(--oc-bg, transparent));
  color: var(--surface-foreground, var(--oc-fg, inherit));
  font-family: var(--font-sans, var(--oc-font, system-ui, sans-serif));
  line-height: 1.4;
}
#root {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.75rem;
  min-block-size: 100vh;
}
.ag-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-title-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.ag-header-actions {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
.ag-card {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  min-inline-size: 0;
  padding: 0.65rem 0.75rem;
  border-radius: var(--radius, var(--oc-radius, 9px));
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.22)));
  background: var(--surface-elevated, var(--oc-elevated, rgba(128, 128, 128, 0.06)));
}
.ag-controls-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: 0.6rem;
  align-items: center;
}
.ag-controls-grid > * {
  min-inline-size: 0;
}
.ag-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-badges-wrap {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
  min-inline-size: 0;
  max-width: 100%;
}
.ag-badges-wrap .oc-sdk-badge {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}
.ag-stats-line {
  font-size: 0.76rem;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
  font-variant-numeric: tabular-nums;
}
.ag-db-line {
  font-size: 0.71rem;
  font-family: var(--font-mono, var(--oc-mono, ui-monospace, monospace));
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ag-filters {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.ag-filter-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-search-wrap {
  flex: 1 1 11rem;
  min-inline-size: 0;
}
.ag-list-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  max-block-size: 19rem;
  overflow-y: auto;
}
.ag-inspector {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  min-inline-size: 0;
  padding: 0.75rem;
  border-radius: var(--radius, var(--oc-radius, 9px));
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.22)));
  background: var(--surface-elevated, var(--oc-elevated, rgba(128, 128, 128, 0.05)));
}
.ag-inspector-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-inspector-meta {
  font-size: 0.75rem;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
  font-variant-numeric: tabular-nums;
}
.ag-field-block {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}
.ag-field-label {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
}
.ag-code-box {
  margin: 0;
  padding: 0.5rem 0.6rem;
  border-radius: calc(var(--radius, var(--oc-radius, 9px)) - 2px);
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.2)));
  background: var(--surface-background, var(--oc-bg, transparent));
  font-family: var(--font-mono, var(--oc-mono, ui-monospace, monospace));
  font-size: 0.76rem;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
  max-block-size: 9rem;
  overflow-y: auto;
}
.ag-prose-box {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.48;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
}
.ag-kv-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
  gap: 0.45rem 0.75rem;
  font-size: 0.76rem;
}
.ag-kv-item {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-inline-size: 0;
}
.ag-kv-key {
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
}
.ag-kv-val {
  font-family: var(--font-mono, var(--oc-mono, ui-monospace, monospace));
  overflow-wrap: anywhere;
}
.ag-s2-section {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-top: 0.55rem;
  border-top: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.2)));
}
.ag-s2-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.ag-s2-meta {
  font-size: 0.72rem;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
  font-variant-numeric: tabular-nums;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.ag-details {
  min-inline-size: 0;
  border-radius: calc(var(--radius, var(--oc-radius, 9px)) - 2px);
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.2)));
  background: var(--surface-background, var(--oc-bg, transparent));
  padding: 0.4rem 0.55rem;
}
.ag-details-summary {
  cursor: pointer;
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--surface-foreground, var(--oc-fg, inherit));
  user-select: none;
}
.ag-details[open] > .ag-details-summary {
  margin-bottom: 0.4rem;
}
.ag-code-tall {
  max-block-size: 14rem;
}
.ag-s2-messages {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}
.ag-s2-msg {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-inline-size: 0;
  padding: 0.45rem 0.55rem;
  border-radius: calc(var(--radius, var(--oc-radius, 9px)) - 2px);
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.2)));
  background: var(--surface-background, var(--oc-bg, transparent));
}
.ag-s2-msg-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
  flex-wrap: wrap;
  font-size: 0.71rem;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
}
.ag-s2-msg-role {
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--surface-foreground, var(--oc-fg, inherit));
}
.ag-tool-call {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-inline-size: 0;
  padding: 0.35rem 0.45rem;
  border-radius: calc(var(--radius, var(--oc-radius, 9px)) - 3px);
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.18)));
  background: var(--surface-elevated, var(--oc-elevated, rgba(128, 128, 128, 0.05)));
}
.ag-tool-call-head {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}
.ag-tool-name {
  font-family: var(--font-mono, var(--oc-mono, ui-monospace, monospace));
  font-size: 0.74rem;
  font-weight: 600;
}
@media (pointer: coarse) {
  .ag-details-summary {
    min-block-size: 2.25rem;
    display: flex;
    align-items: center;
  }
}
`,We=uo(),Hr=document.querySelector("#root"),jn=document.createElement("style");jn.textContent=Gr;document.head.appendChild(jn);var vt=!1,Ie=null,Oe=null,Z=null,tt=null,xe=!1,Ve="ALL",Mt="",Ge=!1,Ne=null,Ct=null,Me=null,Be=0,He=0,$r=50,Ae=new Map,he=new Map,be=new Map,Fe=new Map,Jn,Yn,Mo,Uo,No,kt,Qn,Zn,Qe,et,Ee,$e,De=null,qn,yo,Ze,er,Xe,tr,Ke,It=null,Ue,Q;async function Lo(e,o,t){let r=await We.serviceRequest({method:e,path:o,...t!==void 0?{body:JSON.stringify(t)}:{}}),s=r.body?JSON.parse(r.body):{};if(r.status>=400)throw Error(s.message||`Service request ${o} failed (${r.status})`);return s}function or(e){if(e==="ALLOW")return"success";if(e==="BLOCK")return"error";return"warning"}function Xr(e){switch(e?.toUpperCase()){case"LOW":return"success";case"MEDIUM":return"warning";case"HIGH":case"CRITICAL":return"error";default:return"neutral"}}function nr(e){if(!Number.isFinite(e)||e<=0)return"unknown";try{return new Date(e).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return String(e)}}function Vr(e){if(!Number.isFinite(e)||e<=0)return"";let o=Math.max(0,Math.round((Date.now()-e)/1000));if(o<60)return`${o}s ago`;let t=Math.round(o/60);if(t<60)return`${t}m ago`;let r=Math.round(t/60);if(r<24)return`${r}h ago`;return`${Math.round(r/24)}d ago`}function rr(e){if(!Number.isFinite(e))return"";if(e===0)return"$0";return e<0.01?`$${e.toFixed(5)}`:`$${e.toFixed(4)}`}function Br(e,o,t){let r=[];if(e!==void 0)r.push(`${e} in`);if(o!==void 0)r.push(`${o} out`);if(t!==void 0&&t>0)r.push(`${t} reason`);return r.length>0?r.join(" · "):null}function Wn(e){if(!Number.isFinite(e)||e<=0)return"0B";if(e<1024)return`${e}B`;return`${(e/1024).toFixed(1)}KB`}function Fr(e){switch(e.toLowerCase()){case"completed":return"success";case"aborted":case"partial":case"timeout":return"warning";case"error":return"error";default:return"neutral"}}function zn(e){if(typeof e==="string")return e;try{return JSON.stringify(e,null,2)}catch{return String(e)}}function Po(){let e=Z?.evaluations??[],o=Mt.trim().toLowerCase();return e.filter((t)=>{if(Ge&&Oe&&t.sessionID!==Oe)return!1;if(Ve!=="ALL"&&t.verdict!==Ve)return!1;if(o){if(!(t.toolName.toLowerCase().includes(o)||t.commandPreview.toLowerCase().includes(o)||t.commandString.toLowerCase().includes(o)||(t.reasoning?.toLowerCase().includes(o)??!1)||(t.thinking?.toLowerCase().includes(o)??!1)||(t.userPrompt?.toLowerCase().includes(o)??!1)||(t.model?.toLowerCase().includes(o)??!1)||(t.s2SessionID?.toLowerCase().includes(o)??!1)||t.sessionID.toLowerCase().includes(o)))return!1}return!0})}function Kr(e,o){let t=Fe.get(e),r=he.get(e);if((Ae.has(e)||r==="error")&&t===o)return;if(r==="loading"&&t===o)return;let s=He;Fe.set(e,o),he.set(e,"loading"),be.delete(e);let l=new URLSearchParams({id:e});if(Ie)l.set("directory",Ie);Lo("GET",`/api/eval?${l.toString()}`).then((a)=>{if(s!==He)return;if(a?.detail){if(!Ae.has(e))while(Ae.size>=$r){let c=Ae.keys().next().value;if(c===void 0)break;Ae.delete(c),Fe.delete(c)}Ae.set(e,a.detail),he.delete(e),be.delete(e)}else he.set(e,"error"),be.set(e,"Evaluation detail missing in response.")}).catch((a)=>{if(s!==He)return;he.set(e,"error"),be.set(e,a instanceof Error?a.message:String(a))}).finally(()=>{if(s!==He)return;if(vt&&Ne===e)wo(Po())})}async function ot(){let e=++Be,o=new URLSearchParams;if(Ie)o.set("directory",Ie);let t=o.toString();try{let r=await Lo("GET",`/api/state${t?`?${t}`:""}`);if(e!==Be)return;Z=r,tt=null}catch(r){if(e!==Be)return;tt=r instanceof Error?r.message:String(r)}_e()}async function qe(e,o){if(xe)return;xe=!0;let t=++Be;_e();try{let r=new URLSearchParams;if(Ie)r.set("directory",Ie);let s=r.toString(),l=await Lo("POST",`/api/action${s?`?${s}`:""}`,e);if(t===Be)Z=l.state,tt=null;await We.toast({kind:"success",message:o})}catch(r){let s=r instanceof Error?r.message:String(r);await We.toast({kind:"error",message:s})}finally{xe=!1,_e()}}function Wr(){if(De)De.dispose(),De=null;if($e.innerHTML="",tt){De=Ye($e,{tone:"error",title:"AutoGate service error",body:tt,action:{label:"Retry",onClick:()=>void ot()}});return}if(!Z)return;let e=Z.inFlight.filter((o)=>o.awaitingReview);if(e.length>0){let o=e[0];De=Ye($e,{tone:"warning",title:`${e.length} action${e.length===1?"":"s"} awaiting review`,body:`${o.toolName}${o.commandString?`: ${o.commandString}`:""}`});return}if(Z.breaker.tripped)De=Ye($e,{tone:"error",title:`Circuit breaker tripped (${Z.breaker.consecutiveBlocks}/${Z.breaker.threshold})`,body:"Consecutive blocks reached threshold. Actions will route to manual review until reset.",action:{label:"Reset Breaker",onClick:()=>void qe({action:"resetBreaker"},"Circuit breaker reset")}})}function sr(e,o){let t=document.createElement("div");t.className="ag-tool-call";let r=document.createElement("div");r.className="ag-tool-call-head";let s=document.createElement("span");if(s.className="ag-tool-name",s.textContent=o.name,r.appendChild(s),o.status)le(r,{label:o.status,tone:o.status==="completed"?"success":o.status==="error"?"error":"neutral"});if(t.appendChild(r),o.input!==void 0){let l=document.createElement("pre");l.className="ag-code-box",l.textContent=zn(o.input),t.appendChild(l)}if(o.output!==void 0){let l=document.createElement("span");l.className="ag-field-label",l.textContent="Tool Output";let a=document.createElement("pre");a.className="ag-code-box",a.textContent=zn(o.output),t.append(l,a)}e.appendChild(t)}function zr(e,o){let t=document.createElement("div");t.className="ag-s2-msg",t.dataset.role=o.role;let r=document.createElement("div");r.className="ag-s2-msg-head";let s=document.createElement("span");s.className="ag-s2-msg-role",s.textContent=o.role;let l=[];if(o.model)l.push(o.model);if(o.timestamp)l.push(nr(o.timestamp));let a=document.createElement("span");if(a.textContent=l.join(" · "),r.append(s,a),t.appendChild(r),o.reasoning){let c=document.createElement("span");c.className="ag-field-label",c.textContent="Thinking / Reasoning";let E=document.createElement("pre");E.className="ag-code-box",E.textContent=o.reasoning,t.append(c,E)}if(o.text){let c=document.createElement("p");c.className="ag-prose-box",c.textContent=o.text,t.appendChild(c)}if(o.toolCalls&&o.toolCalls.length>0)for(let c of o.toolCalls)sr(t,c);e.appendChild(t)}function wo(e){if(e.length===0){Q.innerHTML="",Ue.hidden=!0,Me=null;return}Ue.hidden=!1;let o=e.find((_)=>_.id===Ne)??e[0]??null;if(!o){Q.innerHTML="",Ue.hidden=!0,Me=null;return}Ne=o.id,Kr(o.id,Boolean(o.hasS2Session));let t=Ae.get(o.id)??null,r=he.get(o.id)??"idle",s=be.get(o.id)??"",l=JSON.stringify({id:o.id,verdict:o.verdict,dur:o.durationMs,hasS2:Boolean(o.hasS2Session),s2Id:o.s2SessionID??null,model:o.model??null,pt:o.promptTokens??null,ot:o.outputTokens??null,rt:o.reasoningTokens??null,cost:o.cost??null,ds:r,de:s,s2Status:t?.s2Session?.status??null,s2Msgs:t?.s2Session?.messages.length??0,sysLen:t?.systemPrompt?.length??0});if(l===Me)return;Me=l,Q.innerHTML="";let a=t?.evaluation??o,c=t?.s2Session??null,E=document.createElement("div");E.className="ag-inspector-head";let m=document.createElement("div");if(m.className="ag-badges-wrap",le(m,{label:a.verdict,tone:or(a.verdict)}),a.riskLevel)le(m,{label:`Risk: ${a.riskLevel}`,tone:Xr(a.riskLevel)});if(a.userAuthorization)le(m,{label:`Auth: ${a.userAuthorization}`,tone:"info"});if(a.cascade?.winner)le(m,{label:a.cascade.winner==="system1"?"System 1 fast-path":"System 2 escalated",tone:a.cascade.winner==="system1"?"primary":"neutral"});if(c)le(m,{label:`S2: ${c.status}`,tone:Fr(c.status)});let R=document.createElement("span");R.className="ag-inspector-meta",R.textContent=`${nr(a.timestamp)} · ${a.durationMs}ms · ${a.sourceFormat}`,E.append(m,R),Q.appendChild(E);let g=document.createElement("div");g.className="ag-field-block";let T=document.createElement("span");T.className="ag-field-label",T.textContent=`Command / Action (${a.toolName})`;let A=document.createElement("pre");if(A.className="ag-code-box",A.textContent=a.commandString||a.commandPreview||a.toolName,g.append(T,A),Q.appendChild(g),a.reasoning){let _=document.createElement("div");_.className="ag-field-block";let C=document.createElement("span");C.className="ag-field-label",C.textContent="Reasoning";let U=document.createElement("p");U.className="ag-prose-box",U.textContent=a.reasoning,_.append(C,U),Q.appendChild(_)}if(a.thinking&&!c){let _=document.createElement("div");_.className="ag-field-block";let C=document.createElement("span");C.className="ag-field-label",C.textContent="Thinking";let U=document.createElement("pre");U.className="ag-code-box",U.textContent=a.thinking,_.append(C,U),Q.appendChild(_)}if(a.userPrompt){let _=document.createElement("div");_.className="ag-field-block";let C=document.createElement("span");C.className="ag-field-label",C.textContent="User Prompt";let U=document.createElement("p");U.className="ag-prose-box",U.textContent=a.userPrompt,_.append(C,U),Q.appendChild(_)}let P=document.createElement("div");P.className="ag-kv-grid";let v=(_,C)=>{let U=document.createElement("div");U.className="ag-kv-item";let V=document.createElement("span");V.className="ag-kv-key",V.textContent=_;let J=document.createElement("span");J.className="ag-kv-val",J.textContent=C,J.title=C,U.append(V,J),P.appendChild(U)};v("Session",a.sessionID||"n/a");let se=c?.s2SessionID??a.s2SessionID;if(se)v("S2 Session",se);v("Latency",`${a.durationMs} ms`);let M=a.model??c?.model;if(M)v("Model",M);let z=Br(c?.promptTokens??a.promptTokens,c?.outputTokens??a.outputTokens,c?.reasoningTokens??a.reasoningTokens);if(z)v("Tokens",z);if(c&&(c.cacheReadTokens!==void 0&&c.cacheReadTokens>0||c.cacheWriteTokens!==void 0&&c.cacheWriteTokens>0))v("Cache Tokens",`${c.cacheReadTokens??0} read · ${c.cacheWriteTokens??0} write`);let q=c?.cost??a.cost;if(q!==void 0)v("Cost",rr(q));if(a.attempts!==void 0)v("Attempts",String(a.attempts));if(a.targetPath)v("Target Path",a.targetPath);let de=c?.error??a.error;if(de)v("Error",de);if(a.cascade){let _=a.cascade;if(_.mode)v("Cascade Mode",_.mode);if(_.winner)v("Winner",_.winner);if(_.escalationReason)v("Escalation",_.escalationReason);if(_.s1LatencyMs!==void 0)v("S1 Latency",`${_.s1LatencyMs} ms`);if(_.s2LatencyMs!==void 0)v("S2 Latency",`${_.s2LatencyMs} ms`);if(_.s2Aborted!==void 0)v("S2 Aborted",String(_.s2Aborted));if(_.inScopeScore!==void 0)v("In-Scope",_.inScopeScore.toFixed(3));if(_.injectionScore!==void 0)v("Injection",_.injectionScore.toFixed(3));if(_.s1Probs){let C=Object.entries(_.s1Probs).map(([U,V])=>`${U}:${V.toFixed(2)}`).join(" ");if(C)v("S1 Probs",C)}}if(Q.appendChild(P),r==="loading"){let _=document.createElement("div");_.className="ag-s2-section",_.dataset.s2Loading="true";let C=document.createElement("span");C.className="ag-s2-meta",C.textContent=o.hasS2Session||o.s2SessionID?"Loading S2 transcript…":"Loading evaluation details…",_.appendChild(C),Q.appendChild(_);return}if(r==="error"){let _=document.createElement("div");_.className="ag-s2-section",_.dataset.s2Error="true";let C=document.createElement("div");C.className="ag-s2-head";let U=document.createElement("span");U.className="ag-s2-meta",U.textContent=`Could not load evaluation detail: ${s}`;let V=document.createElement("div");ue(V,{label:"Retry",variant:"outline",size:"xs",onClick:()=>{he.delete(o.id),be.delete(o.id),Fe.delete(o.id),Me=null,wo(Po())}}),C.append(U,V),_.appendChild(C),Q.appendChild(_);return}if(c){let _=document.createElement("div");_.className="ag-s2-section",_.dataset.s2Loaded="true";let C=document.createElement("div");C.className="ag-s2-head";let U=document.createElement("span");U.className="ag-field-label",U.textContent="System 2 Transcript";let V=document.createElement("span");V.className="ag-s2-meta";let J=[`${c.messageCount} msgs`];if(c.rawBytes>0)J.push(`${Wn(c.compressedBytes)} / ${Wn(c.rawBytes)} zstd`);if(c.durationMs!==void 0)J.push(`${c.durationMs}ms`);if(V.textContent=J.join(" · "),C.append(U,V),_.appendChild(C),t?.systemPrompt){let k=document.createElement("details");k.className="ag-details",k.dataset.s2Part="system-prompt";let L=document.createElement("summary");if(L.className="ag-details-summary",L.textContent=c.templateHash?`System Prompt Template (${c.templateHash.slice(0,10)})`:"System Prompt Template",k.appendChild(L),c.agentConfig){let p=document.createElement("pre");p.className="ag-code-box",p.textContent=`Agent Config: ${c.agentConfig}`,k.appendChild(p)}let u=document.createElement("pre");u.className="ag-code-box ag-code-tall",u.textContent=t.systemPrompt,k.appendChild(u),_.appendChild(k)}if(c.userPrompt){let k=document.createElement("details");k.className="ag-details",k.open=!0,k.dataset.s2Part="user-prompt";let L=document.createElement("summary");L.className="ag-details-summary",L.textContent="Classifier User Prompt",k.appendChild(L);let u=document.createElement("pre");u.className="ag-code-box ag-code-tall",u.textContent=c.userPrompt,k.appendChild(u),_.appendChild(k)}if(c.messages.length>0){let k=document.createElement("div");k.className="ag-s2-messages";for(let L of c.messages)zr(k,L);_.appendChild(k)}else if(c.toolCalls.length>0||c.reasoning){if(c.reasoning){let k=document.createElement("span");k.className="ag-field-label",k.textContent="S2 Reasoning / Thinking";let L=document.createElement("pre");L.className="ag-code-box",L.textContent=c.reasoning,_.append(k,L)}for(let k of c.toolCalls)sr(_,k)}else{let k=document.createElement("p");k.className="ag-s2-meta",k.textContent=c.status==="aborted"?"S2 session was aborted before producing assistant messages.":"No S2 transcript messages recorded.",_.appendChild(k)}Q.appendChild(_)}}function _e(){if(!vt)return;let e=Z?.config,o=Z?.runtimes.length??0;Jn.update({label:o>0?`${o} live`:"Config",tone:o>0?"info":"neutral"}),Yn.update({disabled:xe}),Mo.update({checked:e?.autoMode??!0,disabled:xe}),Uo.update({value:e?.reviewFallbackMode??"ntfy",disabled:xe}),No.update({value:e?.evalSessionCleanup??"export-and-delete",disabled:xe});let t=Z?.systemOneHealth;if(!t||!t.enabled)kt.update({label:"System 1: disabled",tone:"neutral"});else if(t.reachable)kt.update({label:`System 1: ${t.mode} · reachable`,tone:"success"});else kt.update({label:`System 1: ${t.mode} · unreachable`,tone:"error"});let r=Z?.breaker,s=r?.consecutiveBlocks??0,l=r?.threshold??3;Qn.update({label:`Breaker: ${s}/${l}`,tone:r?.tripped?"error":s>0?"warning":"success"}),Qe.hidden=s===0,Zn.update({disabled:xe||s===0});let a=Z?.stats;if(a&&a.total>0){let T=[];if(a.s2SessionCount&&a.s2SessionCount>0)T.push(`${a.s2SessionCount} S2`);if(a.totalCost&&a.totalCost>0)T.push(rr(a.totalCost));et.textContent=`${a.total} evals · ${a.allow} ALLOW · ${a.block} BLOCK · ${a.unsure} UNSURE · avg ${a.avgLatencyMs}ms · S1 ${a.s1FastPathPct}%${T.length>0?` · ${T.join(" · ")}`:""}`,Ee.hidden=!e,Ee.textContent=e?`DB: ${e.evalDbFile} · Model: ${e.classifierModel}`:"",Ee.title=Ee.textContent}else et.textContent=e?`DB: ${e.evalDbFile} · Model: ${e.classifierModel}`:"Loading AutoGate state…",Ee.hidden=!0,Ee.textContent="";Wr();let c=(Z?.evaluations??[]).filter((T)=>!Ge||!Oe||T.sessionID===Oe),E=c.filter((T)=>T.verdict==="ALLOW").length,m=c.filter((T)=>T.verdict==="BLOCK").length,R=c.filter((T)=>T.verdict==="UNSURE").length;qn.update({activeId:Ve,items:[{id:"ALL",label:"All",count:c.length},{id:"ALLOW",label:"ALLOW",count:E},{id:"BLOCK",label:"BLOCK",count:m},{id:"UNSURE",label:"UNSURE",count:R}]}),Ze.hidden=!Oe,er.update({checked:Ge&&Boolean(Oe),disabled:!Oe});let g=Po();if(g.length===0){if(Xe.hidden=!0,Ke.hidden=!1,It)It.dispose(),It=null;let T=Ve!=="ALL"||Mt.trim().length>0||Ge;It=ko(Ke,{title:Z?"No matching evaluations":"Loading evaluations…",body:T?"Adjust the verdict tabs, search query, or session toggle to see more entries.":"AutoGate evaluation decisions will appear here once permissions are evaluated.",...T?{action:{label:"Clear filters",onClick:()=>{Ve="ALL",Mt="",Ge=!1,yo.update({value:""}),_e()}}}:{}})}else{if(Ke.hidden=!0,Xe.hidden=!1,!g.some((A)=>A.id===Ne))Ne=g[0]?.id??null;let T=g.map((A)=>({id:A.id,leading:A.toolName,title:A.commandPreview||A.toolName,subtitle:`${Vr(A.timestamp)}${A.cascade?.winner?` · ${A.cascade.winner==="system1"?"S1":"S2"}`:""}${A.reasoning?` · ${A.reasoning}`:""}`,badge:{label:A.verdict,tone:or(A.verdict)},meta:`${A.durationMs}ms`}));tr.update({items:T,selectedId:Ne})}wo(g)}function jr(){let e=document.createElement("div");e.className="ag-header";let o=document.createElement("div");o.className="ag-title-group";let t=document.createElement("h1");t.className="ag-title",t.textContent="AutoGate";let r=document.createElement("span");Jn=le(r,{label:"Config",tone:"neutral"}),o.append(t,r);let s=document.createElement("div");s.className="ag-header-actions",Yn=ue(s,{label:"Refresh",variant:"outline",size:"xs",onClick:()=>{He+=1,Ae.clear(),he.clear(),be.clear(),Fe.clear(),Me=null,ot()}}),e.append(o,s);let l=document.createElement("div");l.className="ag-card";let a=document.createElement("div");a.className="ag-controls-grid";let c=document.createElement("div");Mo=xt(c,{label:"Auto Mode",checked:!0,onChange:(M)=>{Mo.update({checked:M}),qe({action:"setAutoMode",enabled:M},M?"Auto Mode enabled":"Auto Mode set to Manual")}});let E=document.createElement("div");E.dataset.control="fallback-select",Uo=gt(E,{label:"Fallback",value:"ntfy",options:[{id:"ntfy",label:"ntfy (Remote)",hint:"Mobile review"},{id:"native",label:"native (Terminal)",hint:"Local prompt"}],onChange:(M)=>{let z=M==="native"?"native":"ntfy";Uo.update({value:z}),qe({action:"setFallbackMode",mode:z},`Fallback set to ${z}`)}});let m=document.createElement("div");m.dataset.control="cleanup-select",No=gt(m,{label:"S2 Cleanup",value:"export-and-delete",options:[{id:"export-and-delete",label:"Export & Delete",hint:"Save DB & remove"},{id:"archive",label:"Archive",hint:"Save DB & keep"}],onChange:(M)=>{let z=M==="archive"?"archive":"export-and-delete";No.update({value:z}),qe({action:"setEvalSessionCleanup",mode:z},`S2 cleanup set to ${z==="archive"?"Archive":"Export & Delete"}`)}}),a.append(c,E,m);let R=document.createElement("div");R.className="ag-status-row";let g=document.createElement("div");g.className="ag-badges-wrap",kt=le(g,{label:"System 1: disabled",tone:"neutral"}),Qn=le(g,{label:"Breaker: 0/3",tone:"success"}),Qe=document.createElement("div"),Qe.hidden=!0,Zn=ue(Qe,{label:"Reset Breaker",variant:"outline",size:"xs",onClick:()=>void qe({action:"resetBreaker"},"Circuit breaker reset")}),R.append(g,Qe),et=document.createElement("div"),et.className="ag-stats-line",Ee=document.createElement("div"),Ee.className="ag-db-line",Ee.hidden=!0,l.append(a,R,et,Ee),$e=document.createElement("div");let T=document.createElement("div");T.className="ag-filters";let A=document.createElement("div");qn=Io(A,{items:[{id:"ALL",label:"All",count:0},{id:"ALLOW",label:"ALLOW",count:0},{id:"BLOCK",label:"BLOCK",count:0},{id:"UNSURE",label:"UNSURE",count:0}],activeId:"ALL",trackBackground:!0,onChange:(M)=>{Ve=M==="ALLOW"||M==="BLOCK"||M==="UNSURE"?M:"ALL",_e()}});let P=document.createElement("div");P.className="ag-filter-row";let v=document.createElement("div");v.className="ag-search-wrap",yo=Ro(v,{value:"",placeholder:"Search tool, command, reason, session…",label:"Filter evaluations",onChange:(M)=>{Mt=M,yo.update({value:M}),_e()}}),Ze=document.createElement("div"),Ze.hidden=!0,er=xt(Ze,{label:"Current session",checked:!1,onChange:(M)=>{Ge=M,_e()}}),P.append(v,Ze),T.append(A,P),Xe=document.createElement("div"),Xe.className="ag-list-wrap",tr=Co(Xe,{items:[],selectedId:null,ariaLabel:"AutoGate evaluation history",emptyText:"No evaluations found",onSelect:(M)=>{Ne=M,_e()}}),Ke=document.createElement("div"),Ke.hidden=!0,Ue=document.createElement("div"),Ue.hidden=!0;let se=document.createElement("div");vo(se,{label:"Evaluation Detail"}),Q=document.createElement("div"),Q.className="ag-inspector",Ue.append(se,Q),Hr.append(e,l,$e,T,Xe,Ke,Ue)}We.onReady((e)=>{if(po(e,document.documentElement),Ie=e.directory,Oe=e.session?.id??null,!vt)vt=!0,jr(),ot(),Ct=setInterval(()=>{ot()},2500);else _e()});We.onDirectory((e)=>{Ie=e,He+=1,++Be,Ae.clear(),he.clear(),be.clear(),Fe.clear(),Me=null,ot()});We.onSession((e)=>{Oe=e?.id??null,_e()});window.addEventListener("pagehide",()=>{if(Ct!==null)clearInterval(Ct),Ct=null});})();

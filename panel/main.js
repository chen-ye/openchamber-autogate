(()=>{var I="openchamber.sdk",x=1;var xt=`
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
`;function bt(e){let o=e.documentElement;if(o.hasAttribute("data-oc-scrollbar-activity"))return;o.setAttribute("data-oc-scrollbar-activity","");let t=new WeakMap;e.addEventListener("scroll",(n)=>{let i=n.target===e?o:n.target;if(!(i instanceof Element))return;if(!i.hasAttribute("data-oc-scrolling"))i.setAttribute("data-oc-scrolling","");let l=t.get(i);if(l!==void 0)clearTimeout(l);t.set(i,setTimeout(()=>{t.delete(i),i.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var Kr=`(${bt.toString()})(document);`;var Ct=128,kt=65536;var Qe=128;var Ze=65536;var Ut=8000,Mt=192000,Nt=120000;var Do=(e)=>{let o=[],t=0,n=0;return{push:(i)=>{o.push(i),n+=i.length;while(n-t>e&&o.length>1){let l=o.shift();n-=l?.length??0,t=0}},pull:(i)=>{let l=0;while(l<i.length&&o.length>0){let a=o[0],c=Math.min(i.length-l,a.length-t);if(i.set(a.subarray(t,t+c),l),l+=c,t+=c,t>=a.length)o.shift(),n-=a.length,t=0}i.fill(0,l)},clear:()=>{o.length=0,t=0,n=0},get size(){return n-t}}};var Vo=/^[a-z][a-z0-9-]{0,39}$/;var Ho=(e)=>Object(e)===e&&!Array.isArray(e),vt=(e,o)=>Object.keys(e).every((t)=>o.includes(t)),$o=(e)=>String(e)===e&&e.length>=1&&e.length<=60,Xo=(e)=>String(e)===e&&e.length>=1&&e.length<=80,Bo=(e)=>{if(!Array.isArray(e)||e.length>4)return!1;let o=new Set;for(let t of e){if(!Ho(t)||!Vo.test(t.id)||!$o(t.label))return!1;if(t.disabled!==void 0&&t.disabled!==!0&&t.disabled!==!1)return!1;if(o.has(t.id))return!1;if(o.add(t.id),t.kind==="button"){if(!vt(t,["kind","id","label","disabled"]))return!1;continue}if(t.kind!=="select"||!vt(t,["kind","id","label","value","options","disabled"]))return!1;if(!Xo(t.value)||!Array.isArray(t.options)||t.options.length<1||t.options.length>16)return!1;let n=new Set;for(let i of t.options){if(!Ho(i)||!vt(i,["value","label"])||!Xo(i.value)||!$o(i.label)||n.has(i.value))return!1;n.add(i.value)}if(!n.has(t.value))return!1}return!0};var Fo=["{id}","{segment}","{segments+}"];var Vn=new Set(Fo);var Ko=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var jn=new Set(Ko);var qe=20000000,et=256;var yt=(e)=>("bytes"in e)?e.bytes.byteLength:e.content.length,Wo=(e,o)=>{if(e.path!==o.path||e.readOnly!==o.readOnly)return!1;if(e.encoding==="text"||o.encoding==="text")return e.encoding==="text"&&o.encoding==="text"&&e.content===o.content;if(e.bytes.byteLength!==o.bytes.byteLength)return!1;for(let t=0;t<e.bytes.byteLength;t+=1)if(e.bytes[t]!==o.bytes[t])return!1;return!0};var jo=/^[A-Za-z0-9_-]{1,80}$/;var zo=["left","right","top","bottom"];var Jo=(e,o=0,t={remaining:16000})=>{if(--t.remaining<0||o>=32)return!1;if(e===null)return!0;let n=Array.isArray(e)?e:Object(e)===e?Object.values(e):[];for(let i of n)if(!Jo(i,o+1,t))return!1;return!0},Lt=(e)=>{if(e===null||e===!0||e===!1)return!0;if(Array.isArray(e))return Object.keys(e).every((o)=>/^(0|[1-9]\d*)$/.test(o)&&Number(o)<e.length)&&e.every(Lt);if(Object(e)===e){let o=Object.getPrototypeOf(e);return(o===null||o===Object.prototype)&&Object.values(e).every(Lt)}return String(e)===e||Number.isFinite(e)},Pt=(e)=>{try{if(String(e.id)!==e.id||!jo.test(e.id)||!Number.isFinite(e.anchor.x)||Math.abs(e.anchor.x)>1e5||!Number.isFinite(e.anchor.y)||Math.abs(e.anchor.y)>1e5||!Number.isFinite(e.anchor.width)||!Number.isFinite(e.anchor.height)||e.anchor.width<=0||e.anchor.height<=0||e.anchor.width>1e5||e.anchor.height>1e5||!Number.isInteger(e.width)||e.width<160||e.width>640||!Number.isInteger(e.height)||e.height<48||e.height>480||e.side!==void 0&&!zo.includes(e.side)||e.focus!==void 0&&e.focus!==!0&&e.focus!==!1||!Jo(e.data)||!Lt(e.data))return!1;return JSON.stringify(e.data).length<=16000}catch{return!1}};var Yo=/^[0-9a-f]{7,64}$/i,Qo=(e)=>Yo.test(e),wt=255,Zo=(e,o,t)=>({openSurface:(n,i)=>e({channel:I,v:x,type:"open-surface",id:o(),payload:i===void 0?{surfaceId:n}:{surfaceId:n,options:i}}),openCommit:(n)=>Qo(n)?e({channel:I,v:x,type:"open-commit",id:o(),payload:{sha:n}}):t("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:n})=>{let i=n.trim();if(!i||i.length>wt)return t(`Base must contain 1 to ${wt} characters.`);return e({channel:I,v:x,type:"open-walkthrough",id:o(),payload:{base:i}})}});var Dt=2000;var er=["file","directory","other","missing"],Ht=(e)=>Boolean(e&&"sessionId"in e),$t=(e)=>Boolean(e&&"sent"in e&&!("sessionId"in e));var tt=500,ot=32000,tr=16000,or=128,rr=200,rt=2000,nr=16000,sr=80,ir=200,ar=16000;var cr=2000;var Xt=20000,nt=1024,st=2000000;var it=64000,at=8000,Vt=4000;var Bt=960000;var lr=999,dr=1e4,Xe=500,ur=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","UNSUPPORTED"],pr=["stopped","starting","ready","failed"],tn=new Set(ur),_r=(e)=>tn.has(e),Er=(e)=>e&&_r(e)?e:"HOST_REJECTED",Ce=(e)=>{if(e===void 0)return!1;if(e===null||e===!0||e===!1)return!0;if(String(e)===e)return!0;if(Number(e)===e)return Number.isFinite(e);if(Array.isArray(e))return e.every(Ce);if(Object(e)===e)return Object.values(e).every(Ce);return!1},Sr=(e)=>Ce(e)&&JSON.stringify(e).length<=ar,qo=(e)=>e?.trim().slice(0,ir)??"",Oe=(e)=>{let o=e.id.trim().slice(0,or),t=e.title.trim().slice(0,rr),n=e.url.trim().slice(0,rt),i=e.text?.trim().slice(0,nr),l=e.author?.trim().slice(0,sr),a=e.kind==="pull"?"pull":"issue",c={providerId:e.providerId.trim(),id:o,title:t||o,url:n,kind:a};if(i)c.text=i;if(l)c.author=l;if(a==="pull"){let S=qo(e.branches?.head),f=qo(e.branches?.base);if(S&&f)c.branches={head:S,base:f}}if(Sr(e.data))c.data=e.data;return c},Ft=(e)=>{let o=Oe(e);if(e.projectId)o.projectId=e.projectId;if(e.navigation)o.navigation=e.navigation;if(e.worktree)o.worktree=e.worktree;return o},Kt=(e)=>{let o={text:e.text.trim().slice(0,tr)};if(e.send)o.send=!0;return o},Wt=(e)=>{if(e===null||!Number.isFinite(e))return null;return Math.min(lr,Math.max(0,Math.round(e)))},jt=(e)=>{if(!Number.isFinite(e))return 0;return Math.min(dr,Math.max(0,Math.ceil(e)))};var ke=(e)=>e.length>0&&e.length<=nt&&!e.includes("\x00")&&!e.includes("\\");var ct=(e)=>{if(!e.startsWith("/")||e.includes("\x00")||e.includes("\\")||e.includes("://"))return!1;if(e.length>cr)return!1;return!e.split("/").some((t)=>t==="."||t==="..")},on=new Set(pr),zt=(e)=>Boolean(e&&"status"in e&&on.has(String(e.status))&&!("body"in e)),lt=(e)=>Boolean(e&&"status"in e&&"body"in e&&Number.isInteger(e.status)),Jt=(e)=>Boolean(e&&"content"in e&&String(e.content)===e.content),Yt=(e)=>Boolean(e&&"written"in e&&e.written===!0),Qt=(e)=>Boolean(e&&"entries"in e&&Array.isArray(e.entries)),rn=new Set(er),Zt=(e)=>Boolean(e&&"kind"in e&&"size"in e&&rn.has(String(e.kind))&&Number.isFinite(e.size)),qt=(e)=>Boolean(e&&"text"in e&&String(e.text)===e.text&&!("status"in e)),nn=new Set(["workspace","shells","ready","directory","session","connection","settings","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),sn=(e)=>Object(e)===e?e:null,Gt=(e)=>String(e)===e&&e.length>0,an=(e)=>{if(!Gt(e.id))return null;if(e.ok===!0){let o={channel:I,v:x,type:"result",id:e.id,ok:!0};if(Object(e.payload)===e.payload)o.payload=e.payload;return o}if(e.ok===!1&&Gt(e.error))return{channel:I,v:x,type:"result",id:e.id,ok:!1,error:e.error,code:Er(Gt(e.code)?e.code:void 0)};return null},eo=(e)=>{let o=sn(e);if(!o||o.channel!==I||o.v!==x)return null;if(o.type==="result")return an(o);if(!nn.has(String(o.type))||Object(o.payload)!==o.payload)return null;return o};var Tr=(e,o,t,n)=>{let i={channel:I,v:x},l=(c)=>c!==void 0&&(!c.trim()||c.length>1024),a=()=>t("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(c)=>{if(l(c.sessionId))return t("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(c.sessionId!==void 0&&!n())return a();return e({...i,type:"session-link",id:o(),payload:{...Oe(c),sessionId:c.sessionId}})},sessionUnlink:({url:c,sessionId:S})=>{if(l(S))return t("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!n())return a();let f=c.trim().slice(0,rt);if(!f)return t("BAD_PATH","A link URL is required.");return e({...i,type:"session-unlink",id:o(),payload:{url:f,sessionId:S}})}}};var fr=(e)=>{if(!e||Object(e)!==e)return!1;let o=e;if(o.kind==="image"){let t=String(o.mime),n=String(o.dataUrl),i=o.background===null?null:String(o.background);return t===o.mime&&t.length>0&&n===o.dataUrl&&n.startsWith("data:")&&(i===null||i===o.background)}if(o.kind==="symbol"){let t=String(o.symbol),n=o.color===null?null:String(o.color);return t===o.symbol&&t.length>0&&(n===null||n===o.color)}return!1};var Ar=(e,o,t,n)=>{let i={channel:I,v:x},l=async(a)=>{if(a.kind!=="projects")t(a.projectId);let c=await e({...i,type:"workspace-read",id:o(),payload:a});if(!c||!("kind"in c)||!("state"in c)||c.kind!==a.kind)return n("Host did not return workspace data.");return c};return{listProjects:async()=>{let a=await l({kind:"projects"});if(a.kind!=="projects")return n("Expected projects.");return a},getProjectIcon:async(a)=>{t(a);let c=await e({...i,type:"project-icon",id:o(),payload:{projectId:a}});if(!fr(c))return n("Host did not return a project icon.");return c},listWorktrees:async(a)=>{let c=await l({kind:"worktrees",projectId:a});if(c.kind!=="worktrees")return n("Expected worktrees.");return c},listSessions:async(a)=>{let c=await l({kind:"sessions",projectId:a});if(c.kind!=="sessions")return n("Expected sessions.");return c}}};var mr=(e)=>("key"in e)&&("metaKey"in e)&&("ctrlKey"in e),cn=(e)=>(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="s";class R extends Error{code;constructor(e,o){super(o);this.name="HostRequestError",this.code=e}}var Or=()=>Promise.reject(new R("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),dt=()=>Promise.reject(new R("BAD_PATH",`File path must be 1 to ${nt} characters without NUL or backslash.`)),ut=(e)=>{if(e===void 0)return;if(Object(e)!==e||Array.isArray(e)||e.scope!==void 0&&e.scope!=="instance"&&e.scope!=="device")throw new R("HOST_REJECTED",'Storage scope must be "instance" or "device".');return e.scope==="device"?"device":void 0},g=(e)=>(e.value+=1,`oc-${e.value}`),to=(e={})=>{let o=e.target??("window"in globalThis?window:null);if(!o)throw new R("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let t=e.acceptSource??((r)=>r===o.parent),n=e.requestTimeoutMs??Xt,i=new Set,l=new Set,a=new Set,c=new Set,S=new Set,f=new Set,p=new Set,O=new Set,E=new Set,m=new Set,k=new Set,V=new Set,N=[],z=null,re=null,Z=new Set,me=new Set,Se=null,Te=null,xe=!1,ne=new Map,se=new Map,ie=new Map,F=!1,u={value:0},_=null,ae=null,He=!1,$e=!1,bo=null,J=null,Co=(r)=>{if(!r)return null;return{sessionId:r.id,phase:r.busy?"started":"completed"}},K=(r)=>{o.parent.postMessage(r,"*")},ko=()=>{if(F||o.parent===o||V.size===0||_?.features?.lateGenerateResults!==!0)return;K({channel:I,v:x,type:"generate-late-listen"})},v=(r,s)=>{for(let A of r)try{A(s)}catch(T){console.error(T)}},Uo=(r)=>{if(!(r instanceof MessageEvent))return;if(!t(r.source))return;let s=eo(r.data);if(!s)return;if(s.type==="workspace"){let T=se.get(s.payload.subscriptionId);if(T)v([T],s.payload.snapshot);return}if(s.type==="shells"){let T=ie.get(s.payload.subscriptionId);if(T)v([T],s.payload.snapshot);return}if(s.type==="microphone-audio"){J?.queue.push(s.payload.samples);return}if(s.type==="microphone-ended"){let T=J;if(!T)return;J=null,T.release(),v(T.endedListeners,s.payload.reason);return}if(s.type==="ready"){if(_=s.payload,ae=Co(s.payload.session),v(i,s.payload),v(l,s.payload.directory),v(a,s.payload.session),ae)v(c,ae);if(v(S,s.payload.connection),v(f,s.payload.settings),v(p,s.payload.item),s.payload.block)v(O,s.payload.block);ko();return}if(s.type==="service-event"){v(E,s.payload);return}if(s.type==="generate-late"){if(V.size===0)N.push(s.payload);else v(V,s.payload);return}if(s.type==="directory"){if(_)_={..._,directory:s.payload.directory};v(l,s.payload.directory);return}if(s.type==="session"){if(_)_={..._,session:s.payload.session};if(!s.payload.session)ae=null;else if(ae?.sessionId!==s.payload.session.id)ae=Co(s.payload.session);v(a,s.payload.session);return}if(s.type==="session-lifecycle"){ae=s.payload,v(c,s.payload);return}if(s.type==="connection"){if(_)_={..._,connection:s.payload.connection};v(S,s.payload.connection);return}if(s.type==="settings"){if(_)_={..._,settings:s.payload.settings};v(f,s.payload.settings);return}if(s.type==="item"){if(_)_={..._,item:s.payload.item};v(p,s.payload.item);let T=r.ports[0];T?.postMessage(null),T?.close();return}if(s.type==="status-control-event"){v(m,s.payload);return}if(s.type==="popover-closed"){v(k,s.payload);return}if(s.type==="action"){let T=(C)=>{if(!F)K({channel:I,v:x,type:"action-result",id:s.id,payload:C})},b=re;if(!b){T({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>b(s.payload)).then(()=>T({ok:!0}),(C)=>{let y=(C instanceof Error?C.message:String(C)).trim();T({ok:!1,error:(y||"Action failed.").slice(0,Xe)})});return}if(s.type==="file-open"){let T=s.payload;if(Te&&Wo(Te,T))return;Te=T,v(Z,s.payload);return}if(s.type==="file-saved"){v(me,s.payload.version);return}if(s.type==="file-snapshot"){let T=(y)=>{if(!F)K({channel:I,v:x,type:"file-snapshot-result",id:s.id,payload:y})},b=(y)=>T({error:(y.trim()||"Could not read the edited file.").slice(0,Xe)}),C=Se;if(!C){b("This extension does not edit files.");return}Promise.resolve().then(()=>C(s.payload.purpose)).then((y)=>{if(yt(y)>qe){b(`The file is over ${qe} ${"bytes"in y?"bytes":"characters"}.`);return}if(y.version.length>et){b(`The snapshot version is over ${et} characters.`);return}T({snapshot:"bytes"in y?{bytes:y.bytes,version:y.version}:{content:y.content,version:y.version}})},(y)=>b(y instanceof Error?y.message:String(y)));return}if(s.type==="resolve"){let T=(C)=>{K({channel:I,v:x,type:"resolve-result",id:s.id,payload:C})},b=z;if(!b){T({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>b(s.payload)).then((C)=>T({item:C?Oe(C):null}),(C)=>{let y=(C instanceof Error?C.message:String(C)).trim();T({error:(y||"Command failed.").slice(0,Xe)})});return}let A=ne.get(s.id);if(!A)return;if(clearTimeout(A.timer),ne.delete(s.id),s.ok){A.resolve(s.payload);return}A.reject(new R(s.code,s.error))};o.addEventListener("message",Uo),K({channel:I,v:x,type:"hello"});let X=(r,s=n)=>{if(F||o.parent===o)return Promise.reject(new R("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((A,T)=>{let b=setTimeout(()=>{ne.delete(r.id),T(new R("HOST_TIMEOUT","Host did not answer in time."))},s);ne.set(r.id,{resolve:A,reject:T,timer:b}),K(r)})},H=(r)=>X(r).then(()=>{return}),G={channel:I,v:x},ht=(r)=>{if(!F&&o.parent!==o)K(r)},Mo=()=>ht({...G,type:"file-save"}),gt=()=>{if(!F&&o.parent!==o)K({...G,type:"microphone-close",id:g(u)})},Br=async()=>{if(J)throw new R("HOST_REJECTED","The microphone is already open in this frame.");if(_?.features?.microphone!==!0)throw new R("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let r=globalThis.AudioContext;if(typeof r!=="function")throw new R("UNSUPPORTED","This frame has no Web Audio.");let s=new r;if(s.sampleRate<Ut||s.sampleRate>Mt)throw s.close().catch(()=>{return}),new R("UNSUPPORTED",`Audio at ${s.sampleRate} Hz is not supported.`);let A=s.state==="suspended"?s.resume().catch(()=>{return}):void 0,T=Do(Math.round(s.sampleRate/4)),b=s.createScriptProcessor(1024,1,1);b.onaudioprocess=(Q)=>T.pull(Q.outputBuffer.getChannelData(0));let C=s.createMediaStreamDestination();b.connect(C);let y=new Set,be={queue:T,endedListeners:y,release:()=>{b.onaudioprocess=null,b.disconnect(),T.clear();for(let Q of C.stream.getTracks())Q.stop();s.close().catch(()=>{return})}};J=be;try{let Q=await X({...G,type:"microphone-open",id:g(u),payload:{sampleRate:s.sampleRate}},Nt);if(!Q||!("opened"in Q)||Q.opened!==!0)throw new R("HOST_REJECTED","Host did not open the microphone.");if(await A,J!==be)throw new R("DISCONNECTED","The microphone closed while it was opening.")}catch(Q){if(J===be)J=null;throw be.release(),gt(),Q}return{stream:C.stream,close:()=>{if(J!==be)return;J=null,be.release(),gt()},onEnded:(Q)=>(y.add(Q),()=>{y.delete(Q)})}},No=(r)=>{if(!mr(r)||!cn(r))return;r.preventDefault(),Mo()},vo=(r)=>{if(!mr(r)||r.key!=="Escape"||_?.surface!=="popover"||!_.popover)return;r.preventDefault(),wo(_.popover.id,"escape").catch(()=>{return})},ze=()=>{let r=_?.surface==="popover"?_.popover:void 0;if(!r)return;let s=He||$e;if(bo===s)return;bo=s,Go(r.id,s).catch(()=>{return})},Je=()=>{if(_?.surface!=="popover"||He)return;He=!0,ze()},yo=(r)=>{if(_?.surface!=="popover"||r.relatedTarget!==null||!He)return;He=!1,ze()},Lo=()=>{if(_?.surface!=="popover"||$e)return;$e=!0,ze()},Po=()=>{if(_?.surface!=="popover"||!$e)return;$e=!1,ze()},q=(r,s=1024)=>{if(!r.trim()||r.length>s)throw new R("HOST_REJECTED",`Identity must contain 1 to ${s} characters.`)},It=async(r,s)=>{if(r.kind!=="projects")q(r.projectId);let A=g(u);se.set(A,s);try{await H({...G,type:"workspace-subscribe",id:g(u),payload:{subscriptionId:A,query:r}})}catch(T){if(se.delete(A),!F)K({...G,type:"workspace-unsubscribe",id:g(u),payload:{subscriptionId:A}});throw T}return()=>{if(!se.delete(A)||F)return;K({...G,type:"workspace-unsubscribe",id:g(u),payload:{subscriptionId:A}})}},Fr=async(r,s)=>{if(r.kind==="session")q(r.sessionId);if(r.kind==="project")q(r.projectId);let A=g(u);ie.set(A,s);try{await H({...G,type:"shells-subscribe",id:g(u),payload:{subscriptionId:A,scope:r}})}catch(T){if(ie.delete(A),!F)K({...G,type:"shells-unsubscribe",id:g(u),payload:{subscriptionId:A}});throw T}return()=>{if(!ie.delete(A)||F)return;K({...G,type:"shells-unsubscribe",id:g(u),payload:{subscriptionId:A}})}},Ye=async(r)=>{if("key"in r&&(r.key.length===0||r.key.length>Ct))throw new R("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(r.op==="set"&&!Ce(r.value))throw new R("HOST_REJECTED","Storage values must be JSON.");if(r.op==="set"&&new TextEncoder().encode(JSON.stringify(r.value)).length>kt)throw new R("HOST_REJECTED","Storage value exceeds 64 KiB.");if(r.scope==="device"&&_?.features?.deviceStorage!==!0)throw new R("UNSUPPORTED","This host does not support device storage.");let s=await X({...G,type:"storage",id:g(u),payload:r});if(!s||!("storage"in s)||s.op!==r.op)throw new R("HOST_REJECTED","Host did not return storage data.");return s},wo=(r,s)=>_?.features?.popovers!==!0&&!(_?.surface==="popover"&&_.popover?.id===r)?Promise.reject(new R("UNSUPPORTED","This host does not support popovers.")):H({...G,type:"popover-close",id:g(u),payload:s?{id:r,reason:s}:{id:r}}),Go=(r,s)=>_?.features?.popovers!==!0&&!(_?.surface==="popover"&&_.popover?.id===r)?Promise.reject(new R("UNSUPPORTED","This host does not support popovers.")):H({...G,type:"popover-anchor",id:g(u),payload:{id:r,active:s}});return o.addEventListener("keydown",vo,!0),o.addEventListener("pointerover",Je),o.addEventListener("pointermove",Je),o.addEventListener("pointerout",yo),o.addEventListener("focus",Lo),o.addEventListener("blur",Po),{onAction:(r)=>(re=r,()=>{if(re===r)re=null}),...Ar(X,()=>g(u),q,(r)=>Promise.reject(new R("HOST_REJECTED",r))),onProjects:(r)=>It({kind:"projects"},(s)=>{if(s.kind==="projects")r(s)}),onWorktrees:(r,s)=>It({kind:"worktrees",projectId:r},(A)=>{if(A.kind==="worktrees")s(A)}),onSessions:(r,s)=>It({kind:"sessions",projectId:r},(A)=>{if(A.kind==="sessions")s(A)}),onRunningShells:(r,s)=>Fr(r,s),readShellOutput:async(r,s)=>{q(r,Qe);let A=s?.cursor;if(A!==void 0&&(!Number.isInteger(A)||A<0))throw new R("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let T=s?.tailBytes;if(T!==void 0&&(!Number.isInteger(T)||T<1||T>Ze))throw new R("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${Ze}.`);let C=await X({...G,type:"shell-output",id:g(u),payload:{shellId:r,cursor:A,tailBytes:T}});if(!C||typeof C.output!=="string"||!Number.isFinite(C.cursor))throw new R("HOST_REJECTED","Host did not return shell output.");return C},stopShell:async(r)=>{if(q(r,Qe),(await X({...G,type:"shell-stop",id:g(u),payload:{shellId:r}}))?.stopped!==!0)throw new R("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(r,s)=>{q(r),await H({...G,type:"open-session",id:g(u),payload:{sessionId:r,messageId:s?.messageId}})},storage:{get:async(r,s)=>{let A=ut(s),T={op:"get",key:r};if(A)T.scope=A;let b=await Ye(T);return b.op==="get"&&b.found?b.value:void 0},set:async(r,s,A)=>{let T=ut(A),b={op:"set",key:r,value:s};if(T)b.scope=T;await Ye(b)},delete:async(r,s)=>{let A=ut(s),T={op:"delete",key:r};if(A)T.scope=A;await Ye(T)},keys:async(r)=>{let s=ut(r),A={op:"keys"};if(s)A.scope=s;let T=await Ye(A);if(T.op!=="keys")throw new R("HOST_REJECTED","Expected storage keys.");return T.keys}},onReady:(r)=>{if(i.add(r),_)r(_);return()=>{i.delete(r)}},onDirectory:(r)=>{if(l.add(r),_)r(_.directory);return()=>{l.delete(r)}},onSession:(r)=>{if(a.add(r),_)r(_.session);return()=>{a.delete(r)}},onSessionLifecycle:(r)=>{if(c.add(r),ae)r(ae);return()=>{c.delete(r)}},onConnection:(r)=>{if(S.add(r),_)r(_.connection);return()=>{S.delete(r)}},onSettings:(r)=>{if(f.add(r),_)r(_.settings);return()=>{f.delete(r)}},onItem:(r)=>{if(p.add(r),_)r(_.item);return()=>{p.delete(r)}},onBlock:(r)=>{if(O.add(r),_?.block)r(_.block);return()=>{O.delete(r)}},onServiceEvent:(r)=>(E.add(r),()=>{E.delete(r)}),onStatusControl:(r)=>(m.add(r),()=>{m.delete(r)}),onPopoverClosed:(r)=>(k.add(r),()=>{k.delete(r)}),setStatusControls:(r)=>{if(_?.features?.statusControls!==!0)return Promise.reject(new R("UNSUPPORTED","This host does not support status controls."));if(!Bo(r))return Promise.reject(new R("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return H({...G,type:"status-controls",id:g(u),payload:{controls:r}})},openPopover:(r)=>{if(_?.features?.popovers!==!0)return Promise.reject(new R("UNSUPPORTED","This host does not support popovers."));if(!Pt(r))return Promise.reject(new R("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return H({...G,type:"popover-open",id:g(u),payload:r})},closePopover:wo,setPopoverAnchorActive:Go,onResolve:(r)=>(z=r,()=>{if(z===r)z=null}),toast:(r)=>{let s=r.message.trim();if(!s||s.length>tt)return Promise.reject(new R("HOST_REJECTED",`Toast message must contain 1 to ${tt} characters.`));if(r.copy&&r.copy!==!0&&(!r.copy.text.length||r.copy.text.length>ot))return Promise.reject(new R("HOST_REJECTED",`Toast copy text must contain 1 to ${ot} characters.`));return H({channel:I,v:x,type:"toast",id:g(u),payload:{...r,message:s}})},openUrl:(r)=>H({channel:I,v:x,type:"open-url",id:g(u),payload:{url:r}}),...Zo(H,()=>g(u),(r)=>Promise.reject(new R("HOST_REJECTED",r))),answerBlock:(r)=>H({channel:I,v:x,type:"block-answer",id:g(u),payload:{text:r.trim().slice(0,Dt)}}),writeClipboard:(r)=>H({channel:I,v:x,type:"clipboard-write",id:g(u),payload:{text:r}}),compose:(r)=>H({channel:I,v:x,type:"compose",id:g(u),payload:r}),attach:(r)=>H({channel:I,v:x,type:"attach",id:g(u),payload:Oe(r)}),startSession:async(r)=>{if(r.projectId!==void 0)q(r.projectId);let s=r.worktree;if(s&&s!==!0)if(s.kind==="existing")q(s.directory);else{if(s.name!==void 0)q(s.name,200);if(s.baseBranch!==void 0)q(s.baseBranch,200)}let A=await X({channel:I,v:x,type:"start-session",id:g(u),payload:Ft(r)},e.requestTimeoutMs??180000);if(!Ht(A))throw new R("HOST_REJECTED","Host did not return a session.");return A},prompt:(r)=>X({channel:I,v:x,type:"prompt",id:g(u),payload:Kt(r)}).then((s)=>{if(!$t(s))throw new R("HOST_REJECTED","Host did not return a prompt result.");return s}),...Tr(H,()=>g(u),(r,s)=>Promise.reject(new R(r,s)),()=>_?.features?.sessionLinks===!0),close:()=>H({channel:I,v:x,type:"close",id:g(u)}),oauthStart:()=>H({channel:I,v:x,type:"oauth-start",id:g(u)}),oauthDisconnect:()=>H({channel:I,v:x,type:"oauth-disconnect",id:g(u)}),request:(r)=>(ct(r.path)?X({channel:I,v:x,type:"request",id:g(u),payload:r}):Or()).then((s)=>{if(!lt(s))throw new R("HOST_REJECTED","Host request result was empty.");return s}),serviceRequest:(r)=>(ct(r.path)?X({channel:I,v:x,type:"service-request",id:g(u),payload:r}):Or()).then((s)=>{if(!lt(s))throw new R("HOST_REJECTED","Host service request result was empty.");return s}),serviceStatus:()=>X({channel:I,v:x,type:"service-status",id:g(u)}).then((r)=>{if(!zt(r))throw new R("HOST_REJECTED","Host did not return service status.");return r}),readFile:(r)=>(ke(r)?X({channel:I,v:x,type:"file-read",id:g(u),payload:{path:r}}):dt()).then((s)=>{if(!Jt(s))throw new R("HOST_REJECTED","Host did not return file content.");return s}),writeFile:(r,s)=>{if(!ke(r))return dt();if(s.length>st)return Promise.reject(new R("FILE_TOO_LARGE",`Content is over ${st} characters.`));return X({channel:I,v:x,type:"file-write",id:g(u),payload:{path:r,content:s}}).then((A)=>{if(!Yt(A))throw new R("HOST_REJECTED","Host did not confirm the write.");return A})},listDir:(r)=>(ke(r)?X({channel:I,v:x,type:"file-list",id:g(u),payload:{path:r}}):dt()).then((s)=>{if(!Qt(s))throw new R("HOST_REJECTED","Host did not return directory entries.");return s}),stat:(r)=>(ke(r)?X({channel:I,v:x,type:"file-stat",id:g(u),payload:{path:r}}):dt()).then((s)=>{if(!Zt(s))throw new R("HOST_REJECTED","Host did not return file status.");return s}),generate:(r)=>{let s=r.prompt.trim(),A=r.system?.trim();if(s.length===0||s.length>it)return Promise.reject(new R("HOST_REJECTED",`Prompt must be 1 to ${it} characters.`));if(A!==void 0&&(A.length===0||A.length>at))return Promise.reject(new R("HOST_REJECTED",`System prompt must be 1 to ${at} characters.`));let T=r.maxOutputTokens===void 0?void 0:Math.min(Vt,Math.max(1,Math.floor(r.maxOutputTokens)));if(T!==void 0&&!Number.isFinite(T))return Promise.reject(new R("HOST_REJECTED","maxOutputTokens must be a number."));let b={prompt:s};if(A!==void 0)b.system=A;if(T!==void 0)b.maxOutputTokens=T;return X({channel:I,v:x,type:"generate",id:g(u),payload:b},e.requestTimeoutMs??Bt).then((C)=>{if(!qt(C))throw new R("HOST_REJECTED","Host did not return generated text.");return C})},onLateGenerateResult:(r)=>{V.add(r);for(let s of N.splice(0))v([r],s);return ko(),()=>{V.delete(r)}},openMicrophone:Br,setBadge:(r)=>H({channel:I,v:x,type:"badge",id:g(u),payload:{count:Wt(r)}}),setHeight:(r)=>H({channel:I,v:x,type:"resize",id:g(u),payload:{height:jt(r)}}),onFileOpen:(r)=>{if(Z.add(r),!xe)xe=!0,o.addEventListener("keydown",No,!0);if(Te)r(Te);return()=>{Z.delete(r)}},onFileSnapshot:(r)=>(Se=r,()=>{if(Se===r)Se=null}),onFileSaved:(r)=>(me.add(r),()=>{me.delete(r)}),reportFileChange:(r)=>ht({...G,type:"file-change",payload:{dirty:r.dirty,edited:r.edited}}),requestFileSave:Mo,reportFileUnsupported:()=>ht({...G,type:"file-unsupported"}),dispose:()=>{for(let r of se.keys())K({...G,type:"workspace-unsubscribe",id:g(u),payload:{subscriptionId:r}});se.clear();for(let r of ie.keys())K({...G,type:"shells-unsubscribe",id:g(u),payload:{subscriptionId:r}});if(ie.clear(),J)gt(),J.release(),J=null;if(F=!0,z=null,re=null,Se=null,Z.clear(),me.clear(),xe)o.removeEventListener("keydown",No,!0);o.removeEventListener("message",Uo),o.removeEventListener("keydown",vo,!0),o.removeEventListener("pointerover",Je),o.removeEventListener("pointermove",Je),o.removeEventListener("pointerout",yo),o.removeEventListener("focus",Lo),o.removeEventListener("blur",Po);for(let r of ne.values())clearTimeout(r.timer),r.reject(new R("HOST_UNAVAILABLE","Host client was disposed."));ne.clear(),i.clear(),l.clear(),a.clear(),c.clear(),S.clear(),f.clear(),p.clear(),O.clear(),E.clear(),m.clear(),k.clear(),V.clear(),N.length=0}}};var Rr=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var hs=new Set(Rr);var hr=["none","agent","user"];var Is=new Set(hr);var ln=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],dn=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],gr=(e,o)=>{o.style.colorScheme=e.mode;for(let[t,n]of ln)o.style.setProperty(t,e.tokens[n]);for(let[t,n,i]of dn){let l=e.tokens[i]??"";o.style.setProperty(t,l),o.style.setProperty(n,l)}o.style.setProperty("font-family",e.tokens.font),o.style.setProperty("font-size",e.tokens.fontSize??"0.875rem"),o.style.setProperty("line-height","1.45"),o.style.setProperty("color",e.tokens.foreground)},oo=(e,o)=>{if(gr(e.theme,o),o.dataset)o.dataset.ocSurface=e.surface,o.dataset.ocTheme=e.theme.mode};var un={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},L=(e,o)=>`var(--${e}, var(--oc-${un[e]}, ${o}))`,le=L("surface-background","transparent"),_t=L("surface-elevated","transparent"),Ue=L("surface-elevated-foreground","inherit"),Y=L("surface-foreground","inherit"),P=L("surface-muted-foreground","gray"),pn=L("surface-muted","transparent"),Re=L("interactive-border","currentColor"),W=L("interactive-hover","transparent"),he=L("interactive-active","transparent"),ro=L("interactive-selection","transparent"),no=L("interactive-selection-foreground","inherit"),ce=L("primary","currentColor"),so=L("primary-text","inherit"),io=L("error-text","inherit"),_n=L("font-sans","inherit"),ao=L("font-mono","monospace"),Cr=L("radius","9px"),co=`calc(${Cr} - 2px)`,Ir=`calc(${Cr} - 4px)`,w=(e,o,t="transparent")=>`color-mix(in srgb, ${e} ${o}%, ${t})`,xr=`background-image: linear-gradient(${W}, ${W});`,lo=(e,o="0.5px")=>`box-shadow: inset 0 0 0 ${o} ${e}, var(--oc-sdk-field-lift);`,uo="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",br="box-shadow: var(--oc-sdk-lit);",po=`inset 0 0.5px 0 0 ${w(Y,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,En=`
:root {
  --oc-sdk-edge: ${w(Y,16)};
  --oc-sdk-field-bg: ${_t};
  --oc-sdk-raised-bg: ${le};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${w(Y,14)};
  --oc-sdk-field-bg: ${w(le,50,_t)};
  --oc-sdk-raised-bg: ${_t};
  --oc-sdk-field-lift: ${po};
  --oc-sdk-raised-lift: ${po};
  --oc-sdk-lit: ${po};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,pt=(e)=>{let o=L(`status-${e}`,"currentColor");return`
.oc-sdk[data-tone="${e}"], .oc-sdk [data-tone="${e}"] { --oc-sdk-tone: ${o}; --oc-sdk-tone-text: ${L(`${e}-text`,"inherit")}; }`},d=(e)=>`calc(${e}rem / 14)`,Sn=`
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
`,Et=`${En}
.oc-sdk { color: ${Y}; font-family: ${_n}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${xr} }
.oc-sdk-mono { font-family: ${ao}; }
.oc-sdk-muted { color: ${P}; }
${pt("success")}${pt("warning")}${pt("error")}${pt("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${ce}; --oc-sdk-tone-text: ${so}; }

.oc-sdk-btn { border-radius: ${co}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Ir}; }
.oc-sdk-btn[data-variant="default"] { color: ${so}; background: ${w(ce,10,le)}; border-color: ${w(ce,12)}; ${br} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${w(ce,16,le)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${w(ce,22,le)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${pn}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${W}, ${W}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${he}, ${he}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${Ue}; ${uo} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${W}, ${W}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${he}, ${he}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${W}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${he}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${L("status-error","red")}; color: ${io}; background: ${w("var(--oc-sdk-tone)",7,le)}; border-color: ${w("var(--oc-sdk-tone)",12)}; ${br} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${w("var(--oc-sdk-tone)",9,le)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${w("var(--oc-sdk-tone)",11,le)}; box-shadow: none; }

.oc-sdk-field-note { color: ${P}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${io}; }
.oc-sdk-input { border-radius: ${co}; background: var(--oc-sdk-field-bg); color: ${Ue}; ${lo("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${P}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${W}, ${W}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${lo(w(Y,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${lo(L("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${ao}; }

.oc-sdk-search-icon { color: ${P}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${ce}; }
.oc-sdk-search-clear { border-radius: ${Ir}; color: ${P}; }
.oc-sdk-search-clear:hover { background: ${W}; color: ${Y}; }

.oc-sdk-trigger { border-radius: ${co}; background: var(--oc-sdk-raised-bg); color: ${Ue}; ${uo} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${W}, ${W}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${he}, ${he}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${P}; }
.oc-sdk-trigger-chevron { color: ${P}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${Ue}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${_t}; background-clip: padding-box; color: ${Ue}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${W}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${ro}; color: ${no}; }
.oc-sdk-option-check { color: ${Y}; }
.oc-sdk-option[data-destructive="true"] { color: ${io}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${w(L("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${P}; }
.oc-sdk-popup-empty { color: ${P}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${Re}; border-radius: 4px; color: ${Y}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${w(Y,60,Re)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${Re}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${le}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${ce}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${xr} }
.oc-sdk-check-desc { color: ${P}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${w(Y,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${P}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${Y}; }
.oc-sdk-tab[aria-selected="true"] { color: ${no}; background: ${ro}; border-color: ${Re}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${Ue}; background: var(--oc-sdk-raised-bg); ${uo} }
.oc-sdk-tab-count { color: ${P}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${w(Y,6)}; color: ${P}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${w("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${W}; }
.oc-sdk-row[aria-selected="true"] { background: ${ro}; color: ${no}; }
.oc-sdk-row-lead { font-family: ${ao}; color: ${P}; }
.oc-sdk-row-sub { color: ${P}; }
.oc-sdk-row-meta { color: ${P}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${P}; }

.oc-sdk-empty-body { color: ${P}; }

.oc-sdk-spinner { color: ${P}; }
.oc-sdk-spinner-ring { border-color: ${Re}; border-top-color: ${ce}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${w("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${P}; }

.oc-sdk-separator { color: ${P}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${w(Re,40)}; }

.oc-sdk-progress-label { color: ${P}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${w(Y,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${ce}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${L("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${L("success-text","inherit")}; }

.oc-sdk-text a { color: ${so}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${w(Re,60)}; }
`,U=`
${xt}
${Sn}
${Et}`;var kr="oc-sdk-ui-style",fe=(e)=>{while(e.firstChild)e.removeChild(e.firstChild)},M=(e)=>{let o=document.getElementById(kr);if(o instanceof HTMLStyleElement){if(o.textContent!==e)o.textContent=e;return}bt(document);let t=document.createElement("style");t.id=kr,t.textContent=e,document.head.appendChild(t)},h=(e,o)=>{let t=document.createElement(e);if(o)t.className=o;return t},j=(e)=>{let o=h("button",e);return o.type="button",o},D=(e,o)=>{let t=o??"";if(e.textContent!==t)e.textContent=t},ee=(e,o,t)=>{if(t===void 0||t===null||t==="")e.removeAttribute(o);else if(e.getAttribute(o)!==t)e.setAttribute(o,t)},Ur=(e,o)=>{let t=(n)=>{if(n.target instanceof Node&&e.contains(n.target))return;o()};return document.addEventListener("pointerdown",t,!0),()=>{document.removeEventListener("pointerdown",t,!0)}};var Tn=()=>{let e=document.createElement("span");return e.className="oc-sdk-spinner-ring",e.setAttribute("aria-hidden","true"),e},de=(e,o)=>{M(U);let t=o,n=j("oc-sdk oc-sdk-btn"),i=Tn(),l=document.createElement("span");n.append(l),e.append(n);let a=()=>{if(n.dataset.variant=t.variant??"default",n.dataset.size=t.size??"default",n.disabled=Boolean(t.disabled)||Boolean(t.loading),n.dataset.loading=t.loading?"true":"false",n.setAttribute("aria-busy",t.loading?"true":"false"),t.loading&&i.parentNode!==n)n.prepend(i);else if(!t.loading&&i.parentNode===n)i.remove();D(l,t.label)},c=()=>{if(t.disabled||t.loading)return;t.onClick()};return n.addEventListener("click",c),a(),{update:(S)=>{t={...t,...S},a()},dispose:()=>{n.removeEventListener("click",c),n.remove()}}};var Mr="http://www.w3.org/2000/svg",fn={search:"M18.031 16.617l4.283 4.282-1.415 1.415-4.282-4.283A8.96 8.96 0 0 1 11 20c-4.968 0-9-4.032-9-9s4.032-9 9-9 9 4.032 9 9a8.96 8.96 0 0 1-1.969 5.617zm-2.006-.742A6.977 6.977 0 0 0 18 11c0-3.868-3.133-7-7-7-3.868 0-7 3.132-7 7 0 3.867 3.132 7 7 7a6.977 6.977 0 0 0 4.875-1.975l.15-.15z",chevron:"M12 13.172l4.95-4.95 1.414 1.414L12 16 5.636 9.636 7.05 8.222z",check:"M10 15.172l9.192-9.193 1.415 1.414L10 18l-6.364-6.364 1.414-1.414z",close:"M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95L7.05 5.636z"},te=(e,o,t)=>{let n=document.createElementNS(Mr,"svg");if(n.setAttribute("viewBox","0 0 24 24"),n.setAttribute("width",String(o)),n.setAttribute("height",String(o)),n.style.width=d(o),n.style.height=d(o),n.setAttribute("aria-hidden","true"),n.setAttribute("fill","currentColor"),t)n.setAttribute("class",t);let i=document.createElementNS(Mr,"path");return i.setAttribute("d",fn[e]),n.append(i),n};var _o=(e,o)=>{M(U);let t=o,n=h("div","oc-sdk oc-sdk-search"),i=h("input","oc-sdk-input");i.type="text",i.spellcheck=!1,i.autocomplete="off",i.setAttribute("role","searchbox");let l=j("oc-sdk-search-clear");l.append(te("close",14)),l.tabIndex=-1,n.append(te("search",16,"oc-sdk-search-icon"),i,l),e.append(n);let a=()=>{let p=t.placeholder??"Search";if(ee(i,"placeholder",p),i.setAttribute("aria-label",t.label??p),l.setAttribute("aria-label","Clear search"),i.value!==t.value)i.value=t.value;n.dataset.active=t.value.trim()===""?"false":"true"},c=()=>{if(t.value!=="")t.onChange("");i.focus()},S=()=>{t.onChange(i.value)},f=(p)=>{if(p.key==="Escape"&&i.value!=="")p.preventDefault(),c()};if(i.addEventListener("input",S),i.addEventListener("keydown",f),l.addEventListener("click",c),a(),t.autofocus)i.focus();return{update:(p)=>{t={...t,...p},a()},dispose:()=>{i.removeEventListener("input",S),i.removeEventListener("keydown",f),l.removeEventListener("click",c),n.remove()}}};var ue=(e,o="vertical")=>{let[t,n]=o==="vertical"?["ArrowDown","ArrowUp"]:["ArrowRight","ArrowLeft"];if(e.key===t||e.ctrlKey&&e.key.toLowerCase()==="n")return"next";if(e.key===n||e.ctrlKey&&e.key.toLowerCase()==="p")return"previous";if(e.key==="Home")return"first";if(e.key==="End")return"last";return null},Ae=(e,o,t)=>{let n=e.filter((S)=>!S.disabled);if(n.length===0)return null;let i=n[0],l=n[n.length-1];if(t==="first"||!i||!l)return i?.id??null;if(t==="last")return l.id;let a=n.findIndex((S)=>S.id===o);if(a===-1)return t==="next"?i.id:l.id;return n[Math.min(n.length-1,Math.max(0,a+(t==="next"?1:-1)))]?.id??null};var Nr=(e,o)=>`${e}-${o??""}`,Eo=(e,o,t,n)=>{let i=j("oc-sdk-option");if(i.id=Nr(e,t.id),i.setAttribute("role",o),i.tabIndex=-1,i.disabled=Boolean(t.disabled),o==="option")i.setAttribute("aria-selected",t.selected?"true":"false");i.dataset.destructive=t.destructive?"true":"false";let l=h("span","oc-sdk-option-label");if(l.textContent=t.label,i.append(l),t.hint){let a=h("span","oc-sdk-option-hint");a.textContent=t.hint,i.append(a)}if(o==="option"){i.dataset.mark="check";let a=h("span","oc-sdk-option-check");a.append(te("check",14)),i.append(a)}return i.addEventListener("pointerenter",n.hover),i.addEventListener("click",n.pick),i},So=(e,o,t,n)=>{let i=Nr(t,n);for(let l of Array.from(e.children))if(l instanceof HTMLElement&&l.classList.contains("oc-sdk-option"))l.dataset.active=l.id===i?"true":"false";ee(o,"aria-activedescendant",n?i:null),e.querySelector('[data-active="true"]')?.scrollIntoView({block:"nearest"})};var An=(e,o)=>{let t=o.getBoundingClientRect();e.style.minWidth=`${Math.round(t.width)}px`,e.style.left=`${Math.round(t.left)}px`,e.style.top=`${Math.round(t.bottom+4)}px`;let n=e.offsetHeight,i=window.innerHeight-t.bottom-8;if(n>i&&t.top-8>i)e.style.top=`${Math.max(8,Math.round(t.top-4-n))}px`;let l=t.left+e.offsetWidth-window.innerWidth+8;if(l>0)e.style.left=`${Math.max(8,Math.round(t.left-l))}px`},To=(e,o,t,n)=>{e.append(t),An(t,o);let i=Ur(e,n),l=()=>{n()},a=(c)=>{if(c.target instanceof Node&&t.contains(c.target))return;n()};return window.addEventListener("resize",l),window.addEventListener("scroll",a,!0),()=>{i(),window.removeEventListener("resize",l),window.removeEventListener("scroll",a,!0),t.remove()}};var vr=(e,o)=>{let t=o.trim().toLowerCase();if(!t)return[...e];return e.filter((n)=>n.label.toLowerCase().includes(t)||n.id.toLowerCase().includes(t))},mn=0,fo=(e,o)=>{M(U);let t=o,n=`oc-sdk-select-${mn+=1}`,i=h("div","oc-sdk oc-sdk-select"),l=h("span","oc-sdk-field-label");l.id=`${n}-label`;let a=j("oc-sdk-trigger");a.setAttribute("aria-haspopup","listbox"),a.setAttribute("aria-labelledby",l.id);let c=h("span","oc-sdk-trigger-value");a.append(c,te("chevron",14,"oc-sdk-trigger-chevron")),i.append(l,a),e.append(i);let S="",f=null,p=null,O=h("div","oc-sdk oc-sdk-popup"),E=h("div","oc-sdk-popup-search"),m=h("input","oc-sdk-input");m.type="text",m.autocomplete="off",E.append(m);let k=h("div");k.setAttribute("role","listbox"),k.tabIndex=-1,O.append(k);let V=()=>vr(t.options,t.searchable?S:""),N=()=>t.searchable?m:k,z=(u)=>{f=u,So(k,N(),n,u)},re=()=>{fe(k);let u=V();if(u.length===0){let _=h("div","oc-sdk-popup-empty");_.textContent="No matches",k.append(_)}for(let _ of u)k.append(Eo(n,"option",{..._,selected:_.id===t.value},{hover:()=>z(_.id),pick:()=>Se(_.id)}));z(u.some((_)=>_.id===f)?f:u[0]?.id??null)},Z=()=>{let u=p;p=null,u?.(),S="",m.value="",a.setAttribute("aria-expanded","false")},me=()=>{if(p||t.disabled)return;if(f=t.value,m.placeholder=t.searchPlaceholder??"Search",t.searchable)O.prepend(E);else E.remove();re(),p=To(i,a,O,Z),a.setAttribute("aria-expanded","true"),N().focus()},Se=(u)=>{if(Z(),a.focus(),u!==t.value)t.onChange(u)},Te=()=>{if(p)Z();else me()},xe=(u)=>{if(!p&&ue(u))u.preventDefault(),me()},ne=(u)=>{let _=ue(u);if(_)u.preventDefault(),z(Ae(V(),f,_));else if(u.key==="Enter"){if(u.preventDefault(),f)Se(f)}else if(u.key==="Escape")u.preventDefault(),Z(),a.focus();else if(t.searchable&&u.target!==m&&u.key.length===1&&!u.ctrlKey&&!u.metaKey)m.focus()},se=()=>{S=m.value,re()},ie=(u)=>{if(p&&!(u.relatedTarget instanceof Node&&i.contains(u.relatedTarget)))Z()},F=()=>{D(l,t.label),l.hidden=!t.label;let u=t.options.find((_)=>_.id===t.value);if(D(c,u?.label??t.placeholder??"Select"),c.dataset.empty=u?"false":"true",a.disabled=Boolean(t.disabled),p)re()};return a.addEventListener("click",Te),a.addEventListener("keydown",xe),O.addEventListener("keydown",ne),m.addEventListener("input",se),i.addEventListener("focusout",ie),F(),{update:(u)=>{t={...t,...u},F()},dispose:()=>{Z(),a.removeEventListener("click",Te),a.removeEventListener("keydown",xe),O.removeEventListener("keydown",ne),m.removeEventListener("input",se),i.removeEventListener("focusout",ie),i.remove()}}};var On=(e,o,t)=>{M(U);let n=o,i=j("oc-sdk oc-sdk-check");i.setAttribute("role",t);let l=h("span",t==="switch"?"oc-sdk-check-thumb":"oc-sdk-check-box");if(t==="checkbox")l.append(te("check",12));let a=h("span","oc-sdk-check-text"),c=h("span","oc-sdk-check-label"),S=h("span","oc-sdk-check-desc");a.append(c,S),i.append(l,a),e.append(i);let f=()=>{i.setAttribute("aria-checked",n.checked?"true":"false"),i.disabled=Boolean(n.disabled),D(c,n.label),D(S,n.description),S.hidden=!n.description},p=()=>{if(!n.disabled)n.onChange(!n.checked)};return i.addEventListener("click",p),f(),{update:(O)=>{n={...n,...O},f()},dispose:()=>{i.removeEventListener("click",p),i.remove()}}};var St=(e,o)=>On(e,o,"switch");var Ao=(e,o)=>{M(U);let t=o,n=h("div","oc-sdk oc-sdk-tabs");n.setAttribute("role","tablist"),e.append(n);let i=()=>{fe(n),n.dataset.track=t.trackBackground?"true":"false";for(let a of t.items){let c=j("oc-sdk-tab");c.setAttribute("role","tab");let S=a.id===t.activeId;c.setAttribute("aria-selected",S?"true":"false"),c.tabIndex=S?0:-1,c.dataset.id=a.id;let f=h("span");if(f.textContent=a.label,c.append(f),a.count!==void 0){let p=h("span","oc-sdk-tab-count");p.textContent=String(a.count),c.append(p)}c.addEventListener("click",()=>{if(a.id!==t.activeId)t.onChange(a.id)}),n.append(c)}},l=(a)=>{let c=ue(a,"horizontal");if(!c)return;let S=Ae(t.items,t.activeId,c);if(S&&S!==t.activeId){a.preventDefault(),t.onChange(S);let f=n.querySelector(`[data-id="${CSS.escape(S)}"]`);if(f instanceof HTMLElement)f.focus()}};return n.addEventListener("keydown",l),i(),{update:(a)=>{t={...t,...a},i()},dispose:()=>{n.removeEventListener("keydown",l),n.remove()}}};var Tt=(e,o)=>{ee(e,"data-tone",o&&o!=="neutral"?o:null)},pe=(e,o)=>{M(U);let t=o,n=h("span","oc-sdk oc-sdk-badge");e.append(n);let i=()=>{D(n,t.label),Tt(n,t.tone)};return i(),{update:(l)=>{t={...t,...l},i()},dispose:()=>{n.remove()}}};var Rn=0,mo=(e,o)=>{M(U);let t=o,n=`oc-sdk-list-${Rn+=1}`,i=h("div","oc-sdk oc-sdk-list");i.setAttribute("role","listbox"),i.tabIndex=0,e.append(i);let l=null,a=(O)=>`${n}-${O}`,c=(O)=>{l=O;for(let E of Array.from(i.children))if(E instanceof HTMLElement)E.dataset.active=E.id===a(O??"")?"true":"false";ee(i,"aria-activedescendant",O?a(O):null),i.querySelector('[data-active="true"]')?.scrollIntoView({block:"nearest"})},S=(O,E)=>{let m=h("span",O);return m.textContent=E,m},f=()=>{if(fe(i),ee(i,"aria-label",t.ariaLabel),t.items.length===0){i.append(S("oc-sdk-list-empty",t.emptyText??"Nothing here")),c(null);return}for(let E of t.items){let m=j("oc-sdk-row");if(m.id=a(E.id),m.setAttribute("role","option"),m.setAttribute("aria-selected",E.id===t.selectedId?"true":"false"),m.disabled=Boolean(E.disabled),m.tabIndex=-1,E.leading)m.append(S("oc-sdk-row-lead",E.leading));let k=h("span","oc-sdk-row-main");if(k.append(S("oc-sdk-row-title",E.title)),E.subtitle)k.append(S("oc-sdk-row-sub",E.subtitle));if(m.append(k),E.badge){let V=S("oc-sdk-badge",E.badge.label);Tt(V,E.badge.tone),m.append(V)}if(E.meta)m.append(S("oc-sdk-row-meta",E.meta));m.addEventListener("click",()=>t.onSelect(E.id)),i.append(m)}let O=t.items.some((E)=>E.id===l&&!E.disabled);c(O?l:t.selectedId??null)},p=(O)=>{let E=ue(O);if(E){O.preventDefault(),c(Ae(t.items,l,E));return}if((O.key==="Enter"||O.key===" ")&&l)O.preventDefault(),t.onSelect(l)};return i.addEventListener("keydown",p),f(),{update:(O)=>{t={...t,...O},f()},dispose:()=>{i.removeEventListener("keydown",p),i.remove()}}};var Oo=(e,o)=>{M(U);let t=o,n=h("div","oc-sdk oc-sdk-empty"),i=h("h2","oc-sdk-empty-title"),l=h("p","oc-sdk-empty-body"),a=h("div","oc-sdk-empty-action");n.append(i,l,a),e.append(n);let c=null,S=()=>{if(D(i,t.title),D(l,t.body),l.hidden=!t.body,a.hidden=!t.action,!t.action){c?.dispose(),c=null;return}let f={label:t.action.label,onClick:t.action.onClick};if(c)c.update(f);else c=de(a,{...f,variant:"outline",size:"sm"})};return S(),{update:(f)=>{t={...t,...f},S()},dispose:()=>{c?.dispose(),c=null,n.remove()}}};var Ve=(e,o)=>{M(U);let t=o,n=h("div","oc-sdk oc-sdk-banner"),i=h("div","oc-sdk-banner-text"),l=h("div","oc-sdk-banner-title"),a=h("div","oc-sdk-banner-body"),c=h("div","oc-sdk-banner-action");i.append(l,a),n.append(i,c),e.append(n);let S=null,f=()=>{if(n.dataset.tone=t.tone,n.setAttribute("role",t.tone==="error"||t.tone==="warning"?"alert":"status"),D(l,t.title),D(a,t.body),a.hidden=!t.body,c.hidden=!t.action,!t.action){S?.dispose(),S=null;return}let p={label:t.action.label,onClick:t.action.onClick};if(S)S.update(p);else S=de(c,{...p,variant:"outline",size:"xs"})};return f(),{update:(p)=>{t={...t,...p},f()},dispose:()=>{S?.dispose(),S=null,n.remove()}}};var Ro=(e,o={})=>{M(U);let t=o,n=h("div","oc-sdk oc-sdk-separator");n.setAttribute("role","separator");let i=h("span");n.append(i),e.append(n);let l=()=>{D(i,t.label),i.hidden=!t.label,n.dataset.labeled=t.label?"true":"false"};return l(),{update:(a)=>{t={...t,...a},l()},dispose:()=>{n.remove()}}};var hn=`
${Et}
*, *::before, *::after {
  box-sizing: border-box;
}
[hidden] {
  display: none !important;
}
html, body {
  margin: 0;
  padding: 0;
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
  padding: 0.65rem 0.75rem;
  border-radius: var(--radius, var(--oc-radius, 9px));
  border: 1px solid var(--interactive-border, var(--oc-border, rgba(128, 128, 128, 0.22)));
  background: var(--surface-elevated, var(--oc-elevated, rgba(128, 128, 128, 0.06)));
}
.ag-controls-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr));
  gap: 0.6rem;
  align-items: center;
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
}
.ag-stats-line {
  font-size: 0.76rem;
  color: var(--surface-muted-foreground, var(--oc-muted, inherit));
  font-variant-numeric: tabular-nums;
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
  max-block-size: 9rem;
  overflow-y: auto;
}
.ag-prose-box {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.48;
  white-space: pre-wrap;
  word-break: break-word;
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
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
`,Ge=to(),gn=document.querySelector("#root"),yr=document.createElement("style");yr.textContent=hn;document.head.appendChild(yr);var ho=!1,De=null,Ee=null,B=null,We=null,ge=!1,Le="ALL",Rt="",Ne=!1,Pe=null,At=null,Lr,Pr,go,Io,mt,wr,Gr,Be,Ke,ve,Me=null,Dr,xo,Fe,Hr,ye,$r,we,ft=null,Ie,_e;async function Xr(e,o,t){let n=await Ge.serviceRequest({method:e,path:o,...t!==void 0?{body:JSON.stringify(t)}:{}}),i=n.body?JSON.parse(n.body):{};if(n.status>=400)throw Error(i.message||`Service request ${o} failed (${n.status})`);return i}function Vr(e){if(e==="ALLOW")return"success";if(e==="BLOCK")return"error";return"warning"}function In(e){switch(e?.toUpperCase()){case"LOW":return"success";case"MEDIUM":return"warning";case"HIGH":case"CRITICAL":return"error";default:return"neutral"}}function xn(e){if(!Number.isFinite(e)||e<=0)return"unknown";try{return new Date(e).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"})}catch{return String(e)}}function bn(e){if(!Number.isFinite(e)||e<=0)return"";let o=Math.max(0,Math.round((Date.now()-e)/1000));if(o<60)return`${o}s ago`;let t=Math.round(o/60);if(t<60)return`${t}m ago`;let n=Math.round(t/60);if(n<24)return`${n}h ago`;return`${Math.round(n/24)}d ago`}function Cn(){let e=B?.evaluations??[],o=Rt.trim().toLowerCase();return e.filter((t)=>{if(Ne&&Ee&&t.sessionID!==Ee)return!1;if(Le!=="ALL"&&t.verdict!==Le)return!1;if(o){if(!(t.toolName.toLowerCase().includes(o)||t.commandPreview.toLowerCase().includes(o)||t.commandString.toLowerCase().includes(o)||(t.reasoning?.toLowerCase().includes(o)??!1)||(t.userPrompt?.toLowerCase().includes(o)??!1)||t.sessionID.toLowerCase().includes(o)))return!1}return!0})}async function je(){let e=new URLSearchParams;if(De)e.set("directory",De);let o=e.toString();try{B=await Xr("GET",`/api/state${o?`?${o}`:""}`),We=null}catch(t){We=t instanceof Error?t.message:String(t)}oe()}async function Ot(e,o){if(ge)return;ge=!0,oe();try{let t=new URLSearchParams;if(De)t.set("directory",De);let n=t.toString();B=(await Xr("POST",`/api/action${n?`?${n}`:""}`,e)).state,We=null,await Ge.toast({kind:"success",message:o})}catch(t){let n=t instanceof Error?t.message:String(t);await Ge.toast({kind:"error",message:n})}finally{ge=!1,oe()}}function kn(){if(Me)Me.dispose(),Me=null;if(ve.innerHTML="",We){Me=Ve(ve,{tone:"error",title:"AutoGate service error",body:We,action:{label:"Retry",onClick:()=>void je()}});return}if(!B)return;let e=B.inFlight.filter((o)=>o.awaitingReview);if(e.length>0){let o=e[0];Me=Ve(ve,{tone:"warning",title:`${e.length} action${e.length===1?"":"s"} awaiting review`,body:`${o.toolName}${o.commandString?`: ${o.commandString}`:""}`});return}if(B.breaker.tripped)Me=Ve(ve,{tone:"error",title:`Circuit breaker tripped (${B.breaker.consecutiveBlocks}/${B.breaker.threshold})`,body:"Consecutive blocks reached threshold. Actions will route to manual review until reset.",action:{label:"Reset Breaker",onClick:()=>void Ot({action:"resetBreaker"},"Circuit breaker reset")}})}function Un(e){if(_e.innerHTML="",e.length===0){Ie.hidden=!0;return}Ie.hidden=!1;let o=e.find((p)=>p.id===Pe)??e[0]??null;if(!o){Ie.hidden=!0;return}Pe=o.id;let t=document.createElement("div");t.className="ag-inspector-head";let n=document.createElement("div");if(n.className="ag-badges-wrap",pe(n,{label:o.verdict,tone:Vr(o.verdict)}),o.riskLevel)pe(n,{label:`Risk: ${o.riskLevel}`,tone:In(o.riskLevel)});if(o.userAuthorization)pe(n,{label:`Auth: ${o.userAuthorization}`,tone:"info"});if(o.cascade?.winner)pe(n,{label:o.cascade.winner==="system1"?"System 1 fast-path":"System 2 escalated",tone:o.cascade.winner==="system1"?"primary":"neutral"});let i=document.createElement("span");i.className="ag-inspector-meta",i.textContent=`${xn(o.timestamp)} · ${o.durationMs}ms · ${o.sourceFormat}`,t.append(n,i),_e.appendChild(t);let l=document.createElement("div");l.className="ag-field-block";let a=document.createElement("span");a.className="ag-field-label",a.textContent=`Command / Action (${o.toolName})`;let c=document.createElement("pre");if(c.className="ag-code-box",c.textContent=o.commandPreview||o.commandString||o.toolName,l.append(a,c),_e.appendChild(l),o.reasoning){let p=document.createElement("div");p.className="ag-field-block";let O=document.createElement("span");O.className="ag-field-label",O.textContent="Reasoning";let E=document.createElement("p");E.className="ag-prose-box",E.textContent=o.reasoning,p.append(O,E),_e.appendChild(p)}if(o.userPrompt){let p=document.createElement("div");p.className="ag-field-block";let O=document.createElement("span");O.className="ag-field-label",O.textContent="User Prompt";let E=document.createElement("p");E.className="ag-prose-box",E.textContent=o.userPrompt,p.append(O,E),_e.appendChild(p)}let S=document.createElement("div");S.className="ag-kv-grid";let f=(p,O)=>{let E=document.createElement("div");E.className="ag-kv-item";let m=document.createElement("span");m.className="ag-kv-key",m.textContent=p;let k=document.createElement("span");k.className="ag-kv-val",k.textContent=O,k.title=O,E.append(m,k),S.appendChild(E)};if(f("Session",o.sessionID||"n/a"),f("Latency",`${o.durationMs} ms`),o.model)f("Model",o.model);if(o.cascade){let p=o.cascade;if(p.mode)f("Cascade Mode",p.mode);if(p.winner)f("Winner",p.winner);if(p.escalationReason)f("Escalation",p.escalationReason);if(p.s1LatencyMs!==void 0)f("S1 Latency",`${p.s1LatencyMs} ms`);if(p.s2LatencyMs!==void 0)f("S2 Latency",`${p.s2LatencyMs} ms`);if(p.s2Aborted!==void 0)f("S2 Aborted",String(p.s2Aborted));if(p.inScopeScore!==void 0)f("In-Scope",p.inScopeScore.toFixed(3));if(p.injectionScore!==void 0)f("Injection",p.injectionScore.toFixed(3));if(p.s1Probs){let O=Object.entries(p.s1Probs).map(([E,m])=>`${E}:${m.toFixed(2)}`).join(" ");if(O)f("S1 Probs",O)}}_e.appendChild(S)}function oe(){if(!ho)return;let e=B?.config,o=B?.runtimes.length??0;Lr.update({label:o>0?`${o} live`:"Config",tone:o>0?"info":"neutral"}),Pr.update({disabled:ge}),go.update({checked:e?.autoMode??!0,disabled:ge}),Io.update({value:e?.reviewFallbackMode??"ntfy",disabled:ge});let t=B?.systemOneHealth;if(!t||!t.enabled)mt.update({label:"System 1: disabled",tone:"neutral"});else if(t.reachable)mt.update({label:`System 1: ${t.mode} · reachable`,tone:"success"});else mt.update({label:`System 1: ${t.mode} · unreachable`,tone:"error"});let n=B?.breaker,i=n?.consecutiveBlocks??0,l=n?.threshold??3;wr.update({label:`Breaker: ${i}/${l}`,tone:n?.tripped?"error":i>0?"warning":"success"}),Be.hidden=i===0,Gr.update({disabled:ge||i===0});let a=B?.stats;if(a&&a.total>0)Ke.textContent=`${a.total} evals · ${a.allow} ALLOW · ${a.block} BLOCK · ${a.unsure} UNSURE · avg ${a.avgLatencyMs}ms · S1 ${a.s1FastPathPct}%`;else Ke.textContent=e?`Log: ${e.evalLogFile} · Model: ${e.classifierModel}`:"Loading AutoGate state…";kn();let c=(B?.evaluations??[]).filter((E)=>!Ne||!Ee||E.sessionID===Ee),S=c.filter((E)=>E.verdict==="ALLOW").length,f=c.filter((E)=>E.verdict==="BLOCK").length,p=c.filter((E)=>E.verdict==="UNSURE").length;Dr.update({activeId:Le,items:[{id:"ALL",label:"All",count:c.length},{id:"ALLOW",label:"ALLOW",count:S},{id:"BLOCK",label:"BLOCK",count:f},{id:"UNSURE",label:"UNSURE",count:p}]}),Fe.hidden=!Ee,Hr.update({checked:Ne&&Boolean(Ee),disabled:!Ee});let O=Cn();if(O.length===0){if(ye.hidden=!0,we.hidden=!1,ft)ft.dispose(),ft=null;let E=Le!=="ALL"||Rt.trim().length>0||Ne;ft=Oo(we,{title:B?"No matching evaluations":"Loading evaluations…",body:E?"Adjust the verdict tabs, search query, or session toggle to see more entries.":"AutoGate evaluation decisions will appear here once permissions are evaluated.",...E?{action:{label:"Clear filters",onClick:()=>{Le="ALL",Rt="",Ne=!1,xo.update({value:""}),oe()}}}:{}})}else{if(we.hidden=!0,ye.hidden=!1,!O.some((m)=>m.id===Pe))Pe=O[0]?.id??null;let E=O.map((m)=>({id:m.id,leading:m.toolName,title:m.commandPreview||m.toolName,subtitle:`${bn(m.timestamp)}${m.cascade?.winner?` · ${m.cascade.winner==="system1"?"S1":"S2"}`:""}${m.reasoning?` · ${m.reasoning}`:""}`,badge:{label:m.verdict,tone:Vr(m.verdict)},meta:`${m.durationMs}ms`}));$r.update({items:E,selectedId:Pe})}Un(O)}function Mn(){let e=document.createElement("div");e.className="ag-header";let o=document.createElement("div");o.className="ag-title-group";let t=document.createElement("h1");t.className="ag-title",t.textContent="AutoGate";let n=document.createElement("span");Lr=pe(n,{label:"Config",tone:"neutral"}),o.append(t,n);let i=document.createElement("div");i.className="ag-header-actions",Pr=de(i,{label:"Refresh",variant:"outline",size:"xs",onClick:()=>void je()}),e.append(o,i);let l=document.createElement("div");l.className="ag-card";let a=document.createElement("div");a.className="ag-controls-grid";let c=document.createElement("div");go=St(c,{label:"Auto Mode",checked:!0,onChange:(N)=>{go.update({checked:N}),Ot({action:"setAutoMode",enabled:N},N?"Auto Mode enabled":"Auto Mode set to Manual")}});let S=document.createElement("div");Io=fo(S,{label:"Fallback",value:"ntfy",options:[{id:"ntfy",label:"ntfy (Remote)",hint:"Mobile review"},{id:"native",label:"native (Terminal)",hint:"Local prompt"}],onChange:(N)=>{let z=N==="native"?"native":"ntfy";Io.update({value:z}),Ot({action:"setFallbackMode",mode:z},`Fallback set to ${z}`)}}),a.append(c,S);let f=document.createElement("div");f.className="ag-status-row";let p=document.createElement("div");p.className="ag-badges-wrap",mt=pe(p,{label:"System 1: disabled",tone:"neutral"}),wr=pe(p,{label:"Breaker: 0/3",tone:"success"}),Be=document.createElement("div"),Be.hidden=!0,Gr=de(Be,{label:"Reset Breaker",variant:"outline",size:"xs",onClick:()=>void Ot({action:"resetBreaker"},"Circuit breaker reset")}),f.append(p,Be),Ke=document.createElement("div"),Ke.className="ag-stats-line",l.append(a,f,Ke),ve=document.createElement("div");let O=document.createElement("div");O.className="ag-filters";let E=document.createElement("div");Dr=Ao(E,{items:[{id:"ALL",label:"All",count:0},{id:"ALLOW",label:"ALLOW",count:0},{id:"BLOCK",label:"BLOCK",count:0},{id:"UNSURE",label:"UNSURE",count:0}],activeId:"ALL",trackBackground:!0,onChange:(N)=>{Le=N==="ALLOW"||N==="BLOCK"||N==="UNSURE"?N:"ALL",oe()}});let m=document.createElement("div");m.className="ag-filter-row";let k=document.createElement("div");k.className="ag-search-wrap",xo=_o(k,{value:"",placeholder:"Search tool, command, reason, session…",label:"Filter evaluations",onChange:(N)=>{Rt=N,xo.update({value:N}),oe()}}),Fe=document.createElement("div"),Fe.hidden=!0,Hr=St(Fe,{label:"Current session",checked:!1,onChange:(N)=>{Ne=N,oe()}}),m.append(k,Fe),O.append(E,m),ye=document.createElement("div"),ye.className="ag-list-wrap",$r=mo(ye,{items:[],selectedId:null,ariaLabel:"AutoGate evaluation history",emptyText:"No evaluations found",onSelect:(N)=>{Pe=N,oe()}}),we=document.createElement("div"),we.hidden=!0,Ie=document.createElement("div"),Ie.hidden=!0;let V=document.createElement("div");Ro(V,{label:"Evaluation Detail"}),_e=document.createElement("div"),_e.className="ag-inspector",Ie.append(V,_e),gn.append(e,l,ve,O,ye,we,Ie)}Ge.onReady((e)=>{if(oo(e,document.documentElement),De=e.directory,Ee=e.session?.id??null,!ho)ho=!0,Mn(),je(),At=setInterval(()=>{je()},2500);else oe()});Ge.onDirectory((e)=>{De=e,je()});Ge.onSession((e)=>{Ee=e?.id??null,oe()});window.addEventListener("unload",()=>{if(At!==null)clearInterval(At),At=null});})();

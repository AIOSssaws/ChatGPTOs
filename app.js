const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{return JSON.parse(localStorage.getItem("chatgptos_"+k))??d}catch{return d}},set(k,v){(()=>{try{localStorage.setItem("chatgptos_"+k,JSON.stringify(v))}catch(e){console.warn("Local storage unavailable",e)}})()}};
let notes=store.get("notes",[]),tasks=store.get("tasks",[]),history=[];
notes=Array.isArray(notes)?notes.filter(n=>n&&typeof n.text==="string").map(n=>({...n,id:n.id??(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random())})):[];
tasks=Array.isArray(tasks)?tasks.filter(t=>t&&typeof t.text==="string").map(t=>({...t,id:t.id??(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random()),done:Boolean(t.done)})):[];
const names={home:"Home",assistant:"AI Assistant",news:"Discover",browser:"Browser",notes:"Notes",tasks:"Tasks",settings:"Settings",local:"Run locally"};
function show(view){$$(".view").forEach(v=>v.classList.add("hidden"));$("#"+view+"View").classList.remove("hidden");$$(".nav").forEach(n=>n.classList.toggle("active",n.dataset.view===view));$("#pageName").textContent=names[view];if(view==="news"&&!$("#newsList").dataset.loaded)loadNews();if(view==="browser")setTimeout(()=>$("#browserAddress").focus(),50);if(view==="settings")loadLocalSettings();render()}
$$("[data-view]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.view)));$("#settingsShortcut").onclick=()=>show("settings");

function render(){renderNotes();renderTasks();}
function renderNotes(){const el=$("#notesList");el.innerHTML="";if(!notes.length){el.innerHTML='<div class="empty">No notes yet. Add your first idea above.</div>';return}notes.forEach(n=>{const row=document.createElement("div");row.className="list-item";const span=document.createElement("span");span.textContent=n.text;const del=document.createElement("button");del.className="delete-btn";del.textContent="×";del.title="Delete note";del.onclick=()=>{notes=notes.filter(x=>x.id!==n.id);store.set("notes",notes);render()};row.append(span,del);el.append(row)})}
function renderTasks(){const el=$("#tasksList");el.innerHTML="";if(!tasks.length){el.innerHTML='<div class="empty">Nothing on your list. Enjoy the breathing room.</div>';return}tasks.forEach(t=>{const row=document.createElement("div");row.className="list-item"+(t.done?" done":"");const cb=document.createElement("input");cb.type="checkbox";cb.checked=t.done;cb.onchange=()=>{t.done=cb.checked;store.set("tasks",tasks);render()};const span=document.createElement("span");span.textContent=t.text;const del=document.createElement("button");del.className="delete-btn";del.textContent="×";del.onclick=()=>{tasks=tasks.filter(x=>x.id!==t.id);store.set("tasks",tasks);render()};row.append(cb,span,del);el.append(row)})}
$("#noteForm").onsubmit=e=>{e.preventDefault();const v=$("#noteInput").value.trim();if(!v)return;notes.unshift({id:(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random()),text:v});store.set("notes",notes);$("#noteInput").value="";render()};
$("#taskForm").onsubmit=e=>{e.preventDefault();const v=$("#taskInput").value.trim();if(!v)return;tasks.unshift({id:(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random()),text:v,done:false});store.set("tasks",tasks);$("#taskInput").value="";render()};
function addMessage(role,text){const row=document.createElement("div");row.className="message "+role;const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;row.append(bubble);$("#chatMessages").append(row);$("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;return bubble}
// Local, on-device language model. No API provider or hard-coded answer path.
const LOCAL_MODEL_DEFAULT="onnx-community/Qwen2.5-0.5B-Instruct";
let localGenerator=null;
let localLoadPromise=null;
let localModelName=store.get("localModel",LOCAL_MODEL_DEFAULT);
let localDevice="unknown";
function loadLocalSettings(){
  const select=$("#localModelSelect");
  if(select)select.value=localModelName;
  updateConnection();
}
function updateConnection(){
  const status=$("#connectionStatus");
  if(!status)return;
  status.textContent=localGenerator
    ?"Model ready · "+localDevice+" · running on this device"
    :localLoadPromise?"Downloading / loading local model…"
    :"Model not loaded · select Download / load model";
}
function setModelProgress(message,percent){
  const label=$("#modelProgressText"),bar=$("#modelProgressBar");
  if(label)label.textContent=message;
  if(bar&&Number.isFinite(percent))bar.style.width=Math.max(0,Math.min(100,percent))+"%";
  const feedback=$("#settingsFeedback");
  if(feedback)feedback.textContent=message;
}
async function loadLocalModel(){
  if(localGenerator)return localGenerator;
  if(localLoadPromise)return localLoadPromise;
  const button=$("#loadLocalModel");
  if(button)button.disabled=true;
  localModelName=$("#localModelSelect")?.value||LOCAL_MODEL_DEFAULT;
  store.set("localModel",localModelName);
  localLoadPromise=(async()=>{
    try{
      setModelProgress("Loading the local AI runtime…",2);
      const {pipeline,env}=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2");
      env.allowLocalModels=false;
      env.useBrowserCache=true;
      const progress_callback=(event)=>{
        if(event.status==="progress"){
          const pct=event.progress??0;
          setModelProgress("Downloading "+(event.file||"model file")+" · "+Math.round(pct)+"%",pct);
        }else if(event.status==="done"){
          setModelProgress("Loaded "+(event.file||"model file"),100);
        }else if(event.status){
          setModelProgress("Model: "+event.status,10);
        }
      };
      if(navigator.gpu){
        try{
          setModelProgress("Trying WebGPU acceleration…",5);
          localGenerator=await pipeline("text-generation",localModelName,{device:"webgpu",dtype:"q4",progress_callback});
          localDevice="WebGPU";
        }catch(gpuError){
          console.warn("WebGPU unavailable for this model; retrying with CPU/WASM.",gpuError);
          setModelProgress("WebGPU could not start. Switching to CPU mode…",5);
          localGenerator=await pipeline("text-generation",localModelName,{device:"wasm",dtype:"q4",progress_callback});
          localDevice="WebAssembly CPU";
        }
      }else{
        setModelProgress("WebGPU is unavailable. Loading with CPU/WebAssembly…",5);
        localGenerator=await pipeline("text-generation",localModelName,{device:"wasm",dtype:"q4",progress_callback});
        localDevice="WebAssembly CPU";
      }
      setModelProgress("Model ready. Your prompts now run locally on this device.",100);
      updateConnection();
      return localGenerator;
    }catch(error){
      localGenerator=null;
      localDevice="unknown";
      setModelProgress("Could not load model: "+error.message,0);
      throw error;
    }finally{
      localLoadPromise=null;
      if(button)button.disabled=false;
      updateConnection();
    }
  })();
  return localLoadPromise;
}
$("#loadLocalModel").onclick=async()=>{
  try{await loadLocalModel();}
  catch(error){console.error("Local model load failed",error);}
};
$("#unloadLocalModel").onclick=()=>{
  if(localGenerator){
    try{localGenerator.dispose?.()}catch(error){console.warn(error)}
  }
  localGenerator=null;
  updateConnection();
  setModelProgress("Model unloaded from memory. Cached model files remain on this device.",0);
};
$("#localModelSelect").onchange=()=>{
  const next=$("#localModelSelect").value;
  if(next!==localModelName&&localGenerator){
    try{localGenerator.dispose?.()}catch(error){console.warn(error)}
    localGenerator=null;
  }
  localModelName=next;
  store.set("localModel",next);
  updateConnection();
};
loadLocalSettings();
$("#chatForm").onsubmit=async event=>{
  event.preventDefault();
  const input=$("#chatInput"),prompt=input.value.trim();
  if(!prompt)return;
  input.value="";
  addMessage("user",prompt);
  const pending=addMessage("assistant","Loading the on-device model…");
  try{
    const generator=await loadLocalModel();
    pending.textContent="Thinking locally…";
    const messages=[{role:"system",content:"You are the ChatGPTOS local assistant. Give accurate, useful answers. If you are unsure, say so."},...history,{role:"user",content:prompt}];
    const result=await generator(messages,{
      max_new_tokens:512,
      temperature:0.7,
      do_sample:true,
    });
    const generated=result?.[0]?.generated_text;
    const answer=typeof generated==="string"
      ?generated
      :Array.isArray(generated)
        ?generated.filter(item=>item.role==="assistant").at(-1)?.content||""
        :"";
    if(!answer.trim())throw new Error("The model returned an empty result. Try a different prompt.");
    pending.textContent=answer.trim();
    history=messages.concat([{role:"assistant",content:answer.trim()}]).slice(-16);
  }catch(error){
    pending.textContent="Local AI error: "+error.message;
    console.error("Local inference failed",error);
  }
};
async function loadNews(){const el=$("#newsList");el.innerHTML='<div class="empty">Loading stories…</div>';try{const r=await fetch("https://hacker-news.firebaseio.com/v0/topstories.json");if(!r.ok)throw Error("Feed unavailable");const ids=(await r.json()).slice(0,12);const results=await Promise.allSettled(ids.map(id=>fetch("https://hacker-news.firebaseio.com/v0/item/"+id+".json").then(x=>{if(!x.ok)throw Error("Story unavailable");return x.json()})));const items=results.filter(result=>result.status==="fulfilled").map(result=>result.value);el.innerHTML="";items.filter(x=>x&&x.title&&x.url).forEach((x,i)=>{const row=document.createElement("div");row.className="news-item";const num=document.createElement("span");num.className="news-number";num.textContent=String(i+1).padStart(2,"0");const wrap=document.createElement("div");const a=document.createElement("a");a.href=x.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=x.title;const meta=document.createElement("div");meta.className="news-meta";meta.textContent=(x.score||0)+" points · "+(x.descendants||0)+" comments";wrap.append(a,meta);row.append(num,wrap);el.append(row)});$("#newsList").dataset.loaded="yes"}catch(e){el.innerHTML='<div class="empty">Could not load stories. Check your connection and try again.</div>'}}
$("#refreshNews").onclick=()=>{delete $("#newsList").dataset.loaded;loadNews()};
render();
// Desktop launcher: the taskbar and sidebar open the same app windows.
document.querySelectorAll(".dock [data-view]").forEach(button=>button.addEventListener("click",()=>show(button.dataset.view)));
document.querySelectorAll(".view").forEach(panel=>{panel.setAttribute("role","region");panel.setAttribute("aria-label",panel.id.replace("View","")+" window");});

/* Windows 11 Start menu behavior */
const startMenu=document.querySelector("#startMenu");
const startButton=document.querySelector("#startButton");
function toggleStart(force){const open=typeof force==="boolean"?force:startMenu.classList.contains("hidden");startMenu.classList.toggle("hidden",!open);if(open)document.querySelector("#startSearch").focus();}
startButton.addEventListener("click",()=>toggleStart());
document.querySelector("#taskSearch").addEventListener("click",()=>toggleStart(true));
document.querySelector("#startSettings").addEventListener("click",()=>{toggleStart(false);show("settings")});
startMenu.querySelectorAll("[data-view]").forEach(button=>button.addEventListener("click",()=>{toggleStart(false);show(button.dataset.view)}));
document.addEventListener("click",event=>{if(!startMenu.contains(event.target)&&!startButton.contains(event.target)&&!document.querySelector("#taskSearch").contains(event.target))toggleStart(false)});
document.addEventListener("keydown",event=>{if(event.key==="Escape")toggleStart(false)});
document.querySelector("#startSearch").addEventListener("input",event=>{const q=event.target.value.toLowerCase();startMenu.querySelectorAll(".start-app-grid button").forEach(button=>button.hidden=!button.textContent.toLowerCase().includes(q));});
document.querySelector("#showAllApps").addEventListener("click",()=>{const search=document.querySelector("#startSearch");search.value="";startMenu.querySelectorAll(".start-app-grid button").forEach(button=>button.hidden=false);search.focus()});
function updateTaskClock(){const d=new Date();document.querySelector("#taskClock").textContent=d.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});}
updateTaskClock();setInterval(updateTaskClock,15000);

// Local hosting guide: copy the platform-specific server command.
document.querySelectorAll(".copy-command").forEach(button=>button.addEventListener("click",async()=>{const original=button.textContent;try{await navigator.clipboard.writeText(button.dataset.copy);button.textContent="Copied!";}catch{button.textContent="Copy unavailable — select the command above";}setTimeout(()=>button.textContent=original,2200);}));


/* Browser workspace: reliable URL/search navigation with external-tab fallback. */
const browserHistory=[];let browserIndex=-1;
function resolveBrowserAddress(value){
 const raw=String(value||"").trim();
 if(!raw)return "https://www.google.com/";
 if(/^https?:\/\//i.test(raw))return raw;
 if(/^(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(raw))return "http://"+raw;
 if(/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(raw))return "https://"+raw;
 return "https://www.google.com/search?q="+encodeURIComponent(raw);
}
function updateBrowserButtons(){
 $("#browserBack").disabled=browserIndex<=0;
 $("#browserForward").disabled=browserIndex>=browserHistory.length-1;
}
function navigateBrowser(value,add=true){
 try{
  const url=new URL(resolveBrowserAddress(value));
  if(!["http:","https:"].includes(url.protocol))throw new Error("Only HTTP and HTTPS websites are supported.");
  $("#browserAddress").value=url.href;
  $("#browserFrame").src=url.href;
  $("#browserHint").textContent="Trying to display "+url.hostname+" here. If it stays blank or says it refused to connect, use Open in new tab.";
  if(add){
   if(browserHistory[browserIndex]!==url.href){
    browserHistory.splice(browserIndex+1);
    browserHistory.push(url.href);
    browserIndex=browserHistory.length-1;
   }
  }
  updateBrowserButtons();
 }catch(error){$("#browserHint").textContent=error.message||"That address is not valid."}
}
$("#browserForm").onsubmit=event=>{event.preventDefault();navigateBrowser($("#browserAddress").value)};
$("#browserExternal").onclick=()=>{
 const url=resolveBrowserAddress($("#browserAddress").value);
 const opened=window.open(url,"_blank");
 if(!opened)$("#browserHint").textContent="Your browser blocked the new tab. Allow pop-ups for this ChatGPTOS site, then try again.";
 else $("#browserHint").textContent="Opened "+new URL(url).hostname+" in a new browser tab.";
};
$("#browserBack").onclick=()=>{if(browserIndex>0){browserIndex--;navigateBrowser(browserHistory[browserIndex],false)}};
$("#browserForward").onclick=()=>{if(browserIndex<browserHistory.length-1){browserIndex++;navigateBrowser(browserHistory[browserIndex],false)}};
$("#browserReload").onclick=()=>{const frame=$("#browserFrame");try{frame.contentWindow.location.reload()}catch{frame.src=frame.src}};
$("#browserAddress").addEventListener("keydown",event=>{if(event.key==="Escape")event.target.blur()});
navigateBrowser($("#browserAddress").value||"https://www.google.com",true);

/* Startup splash: always dismiss, even if storage or animation APIs are unavailable. */
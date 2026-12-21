const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{return JSON.parse(localStorage.getItem("chatgptos_"+k))??d}catch{return d}},set(k,v){(()=>{try{localStorage.setItem("chatgptos_"+k,JSON.stringify(v))}catch(e){console.warn("Local storage unavailable",e)}})()}};
let notes=store.get("notes",[]),tasks=store.get("tasks",[]),history=[];
notes=Array.isArray(notes)?notes.filter(n=>n&&typeof n.text==="string").map(n=>({...n,id:n.id??(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random())})):[];
tasks=Array.isArray(tasks)?tasks.filter(t=>t&&typeof t.text==="string").map(t=>({...t,id:t.id??(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random()),done:Boolean(t.done)})):[];
const names={home:"Home",assistant:"AI Assistant",news:"Discover",browser:"Browser",notes:"Notes",tasks:"Tasks",settings:"Settings",local:"Run locally"};
function show(view){$$(".view").forEach(v=>v.classList.add("hidden"));$("#"+view+"View").classList.remove("hidden");$$(".nav").forEach(n=>n.classList.toggle("active",n.dataset.view===view));$("#pageName").textContent=names[view];if(view==="news"&&!$("#newsList").dataset.loaded)loadNews();if(view==="browser")setTimeout(()=>$("#browserAddress").focus(),50);if(view==="settings")loadApiSettings();render()}
$$("[data-view]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.view)));$("#settingsShortcut").onclick=()=>show("settings");

function render(){renderNotes();renderTasks();}
function renderNotes(){const el=$("#notesList");el.innerHTML="";if(!notes.length){el.innerHTML='<div class="empty">No notes yet. Add your first idea above.</div>';return}notes.forEach(n=>{const row=document.createElement("div");row.className="list-item";const span=document.createElement("span");span.textContent=n.text;const del=document.createElement("button");del.className="delete-btn";del.textContent="×";del.title="Delete note";del.onclick=()=>{notes=notes.filter(x=>x.id!==n.id);store.set("notes",notes);render()};row.append(span,del);el.append(row)})}
function renderTasks(){const el=$("#tasksList");el.innerHTML="";if(!tasks.length){el.innerHTML='<div class="empty">Nothing on your list. Enjoy the breathing room.</div>';return}tasks.forEach(t=>{const row=document.createElement("div");row.className="list-item"+(t.done?" done":"");const cb=document.createElement("input");cb.type="checkbox";cb.checked=t.done;cb.onchange=()=>{t.done=cb.checked;store.set("tasks",tasks);render()};const span=document.createElement("span");span.textContent=t.text;const del=document.createElement("button");del.className="delete-btn";del.textContent="×";del.onclick=()=>{tasks=tasks.filter(x=>x.id!==t.id);store.set("tasks",tasks);render()};row.append(cb,span,del);el.append(row)})}
$("#noteForm").onsubmit=e=>{e.preventDefault();const v=$("#noteInput").value.trim();if(!v)return;notes.unshift({id:(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random()),text:v});store.set("notes",notes);$("#noteInput").value="";render()};
$("#taskForm").onsubmit=e=>{e.preventDefault();const v=$("#taskInput").value.trim();if(!v)return;tasks.unshift({id:(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random()),text:v,done:false});store.set("tasks",tasks);$("#taskInput").value="";render()};
function addMessage(role,text){const row=document.createElement("div");row.className="message "+role;const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;row.append(bubble);$("#chatMessages").append(row);$("#chatMessages").scrollTop=$("#chatMessages").scrollHeight;return bubble}
const providerPresets={openai:{url:"https://api.openai.com/v1",model:"gpt-4.1-mini"},openrouter:{url:"https://openrouter.ai/api/v1",model:"openai/gpt-4o-mini"},groq:{url:"https://api.groq.com/openai/v1",model:"llama-3.3-70b-versatile"},together:{url:"https://api.together.xyz/v1",model:"meta-llama/Llama-3.3-70B-Instruct-Turbo"},mistral:{url:"https://api.mistral.ai/v1",model:"mistral-small-latest"},ollama:{url:"http://localhost:11434/v1",model:"llama3.2"},custom:{url:"",model:""}};
function loadApiSettings(){const p=store.get("provider","openai");$("#providerSelect").value=p;$("#apiBaseUrl").value=store.get("apiBaseUrl",providerPresets[p]?.url||"");$("#apiKey").value=store.get("apiKey","");$("#modelSelect").value=store.get("model",providerPresets[p]?.model||"");}
$("#providerSelect").onchange=()=>{const p=$("#providerSelect").value;$("#apiBaseUrl").value=providerPresets[p].url;$("#modelSelect").value=providerPresets[p].model;};
function updateConnection(){const key=store.get("apiKey","");const p=store.get("provider","openai");$("#connectionStatus").textContent=(key||p==="ollama")?"Provider: "+p+" · Configured":"Set provider details in Settings to connect"}updateConnection();
$("#saveSettings").onclick=()=>{const key=$("#apiKey").value.trim(),provider=$("#providerSelect").value,base=$("#apiBaseUrl").value.trim().replace(/\/+$/,""),model=$("#modelSelect").value.trim();if(!base||!model){$("#settingsFeedback").textContent="Enter an API base URL and model ID.";return}if(provider!=="ollama"&&!key){$("#settingsFeedback").textContent="Enter the API key for this provider.";return}try{new URL(base)}catch{$("#settingsFeedback").textContent="Enter a valid API URL.";return}store.set("provider",provider);store.set("apiBaseUrl",base);store.set("apiKey",key);store.set("model",model);updateConnection();$("#settingsFeedback").textContent="Provider settings saved in this browser.";};
$("#clearKey").onclick=()=>{try{localStorage.removeItem("chatgptos_apiKey");localStorage.removeItem("chatgptos_apiBaseUrl");$("#apiKey").value="";updateConnection();$("#settingsFeedback").textContent="API key removed from this browser."}catch(error){$("#settingsFeedback").textContent="Could not access browser storage: "+error.message}};
loadApiSettings();
$("#chatForm").onsubmit=async e=>{e.preventDefault();const input=$("#chatInput"),prompt=input.value.trim();if(!prompt)return;input.value="";addMessage("user",prompt);const key=store.get("apiKey",""),base=store.get("apiBaseUrl","https://api.openai.com/v1").replace(/\/+$/,"");if(!base){addMessage("assistant","Please configure an API provider in Settings first.");return}if(!key&&store.get("provider","openai")!=="ollama"){addMessage("assistant","Please add your provider API key in Settings first.");return}const pending=addMessage("assistant","Thinking…");const sendHistory=history.concat([{role:"user",content:prompt}]);try{const cleanBase=base.replace(/\/+$/,"");const endpoint=/\/chat\/completions$/i.test(cleanBase)?cleanBase:/\/v1$/i.test(cleanBase)?cleanBase+"/chat/completions":cleanBase+"/v1/chat/completions";const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",...(key?{"Authorization":"Bearer "+key}:{})},body:JSON.stringify({model:store.get("model","gpt-4.1-mini"),messages:[{role:"system",content:"You are the helpful assistant inside ChatGPTOS. Be clear, practical, and friendly."},...sendHistory]})});const raw=await response.text();let data={};try{data=raw?JSON.parse(raw):{}}catch{throw new Error(raw||"The API returned an unreadable response.")}if(!response.ok)throw new Error(data.error?.message||data.message||"API request failed (HTTP "+response.status+").");const rawAnswer=data.choices?.[0]?.message?.content;const answer=Array.isArray(rawAnswer)?rawAnswer.map(part=>part.text||"").join("\n"):(rawAnswer||"No response received.");pending.textContent=answer;history=sendHistory.concat([{role:"assistant",content:answer}]).slice(-20)}catch(err){pending.textContent="Could not reach the AI service: "+err.message+" — check your API key, model, and connection."}};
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
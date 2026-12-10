// Rosie's Journal — browser-only edition.
// Her password is created on first use and stored as a salted PBKDF2 hash.
// Journal entries, decorations and achievements are saved in this browser.
const STORE = "rosieJournal:";
const AUTH_KEY = STORE + "auth";
const SESSION_KEY = STORE + "session";
const PROMPTS = ["What is one thing your heart needs today?", "What made you smile when you least expected it?", "What have you been keeping to yourself lately?", "When do you feel most comfortable being yourself?", "What is something you wish people noticed about you?", "What would a perfect slow morning look like?", "What feeling have you found difficult to explain?", "What is one little thing you are grateful for today?", "What do you miss about a time in your life?", "What would you tell your younger self if she were here?", "What has been making your days feel heavy?", "What makes you feel loved and appreciated?", "What is something you are learning to accept about yourself?", "What is one memory that always makes you smile?", "What do you need to give yourself permission to do?", "What is something you are excited about, even a little?", "When was the last time you felt truly understood?", "What would you like to let go of before tomorrow?", "What is one kind thing you can do for yourself today?", "What does feeling beautiful mean to you beyond appearance?", "What is something you are proud of but rarely talk about?", "What kind of friendship makes you feel safe?", "What has your mind been returning to again and again?", "What is one boundary that would make your life gentler?", "What would you do if you were not worried about being judged?", "What is something you wish you could say out loud?", "What is your favourite way to comfort yourself?", "What is one dream you do not want to give up?", "What does happiness look like in your ordinary everyday life?", "What is something you have outgrown?", "What do you wish you had more time for?", "What is a small moment from today worth remembering?", "What do you find difficult to forgive yourself for?", "What makes a place feel warm and welcoming to you?", "What is something you want to try just for fun?", "What do you need more of this week: rest, laughter, courage or connection?", "What is one thing you love about the person you are becoming?", "What is a worry you can put down for tonight?", "What do you wish someone would ask you?", "What is something you have handled better than you realise?", "What makes you feel confident and capable?", "What is one thing you can celebrate about yourself today?", "What do you want your future self to remember about this season?", "What is something you are ready to be honest about?", "What is one thing that makes you feel at home in your own skin?", "What kind of life would feel peaceful and meaningful to you?", "What is something you would like to do with someone you love?", "What do you need to hear on a difficult day?", "What is one thing you can stop comparing yourself about?", "What is a beautiful detail you noticed recently?", "What is one thing you would like to make more space for?", "What helps you feel grounded when life gets busy?", "What is something you want to thank yourself for?", "What does taking care of yourself look like today?", "What is one fear you would like to become braver than?", "What would make this month feel special?", "What do you love about the way your friends see you?", "What is a little tradition you would like to create?", "What does being gentle with yourself mean right now?", "What is something you are looking forward to?"];
const ACHIEVEMENTS = [
  {category:"FIRST LITTLE STEPS",items:[
    ["✿","The First Page","Complete your very first journal page.",s=>s.total>=1],
    ["♡","Finding My Words","Complete 5 daily pages.",s=>s.total>=5],
    ["☆","A Little Routine","Complete 10 daily pages.",s=>s.total>=10],
    ["✧","A Growing Story","Complete 25 daily pages.",s=>s.total>=25],
    ["❀","A Hundred Memories","Complete 100 daily pages.",s=>s.total>=100],
    ["୨୧","My Story Continues","Complete 250 daily pages.",s=>s.total>=250]
  ]},
  {category:"GENTLE CONSISTENCY",items:[
    ["7","Seven Sweet Days","Write on 7 consecutive days.",s=>s.streak>=7],
    ["14","Two Weeks Together","Write on 14 consecutive days.",s=>s.streak>=14],
    ["30","A Month of Me","Write on 30 consecutive days.",s=>s.streak>=30],
    ["50","Steady Heart","Write on 50 consecutive days.",s=>s.streak>=50],
    ["100","A Hundred-Day Glow","Write on 100 consecutive days.",s=>s.streak>=100]
  ]},
  {category:"MONTHLY KEEPSAKES",items:[
    ["JAN","January Bloom","Complete every day in January.",s=>s.months.includes("01")],
    ["FEB","February Love","Complete every day in February.",s=>s.months.includes("02")],
    ["MAR","March Memories","Complete every day in March.",s=>s.months.includes("03")],
    ["APR","April Showers","Complete every day in April.",s=>s.months.includes("04")],
    ["MAY","May Magic","Complete every day in May.",s=>s.months.includes("05")],
    ["JUN","June Sunshine","Complete every day in June.",s=>s.months.includes("06")],
    ["JUL","July Joy","Complete every day in July.",s=>s.months.includes("07")],
    ["AUG","August Adventures","Complete every day in August.",s=>s.months.includes("08")],
    ["SEP","September Stories","Complete every day in September.",s=>s.months.includes("09")],
    ["OCT","October Glow","Complete every day in October.",s=>s.months.includes("10")],
    ["NOV","November Notes","Complete every day in November.",s=>s.months.includes("11")],
    ["DEC","December Dreams","Complete every day in December.",s=>s.months.includes("12")],
    ["12","A Whole Year of Pages","Complete every day in all 12 months of a calendar year.",s=>s.fullYears.length>0]
  ]},
  {category:"YEAR-END MAGIC",items:[
    ["2027","My First Year","Complete every day of a calendar year.",s=>s.fullYears.length>=1],
    ["♡","Two Years of Memories","Complete two full calendar years.",s=>s.fullYears.length>=2],
    ["✿","Three Years of Growth","Complete three full calendar years.",s=>s.fullYears.length>=3],
    ["∞","Five-Year Keepsake","Complete five full calendar years.",s=>s.fullYears.length>=5]
  ]}
];

const $ = id => document.getElementById(id);
const authScreen=$("authScreen"), app=$("app");
let selectedDate=new Date(2027,0,1);
let unlockedBefore=new Set();
const monthNames=["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];

function getAuth(){try{return JSON.parse(localStorage.getItem(AUTH_KEY));}catch{return null;}}
function showAuth(){
  authScreen.classList.remove("hidden");app.classList.add("hidden");
  const hasPassword=!!getAuth();
  $("setupPanel").classList.toggle("hidden",hasPassword);
  $("loginPanel").classList.toggle("hidden",!hasPassword);
}
function bytesToBase64(bytes){return btoa(String.fromCharCode(...new Uint8Array(bytes)));}
function base64ToBytes(value){return Uint8Array.from(atob(value),c=>c.charCodeAt(0));}
async function derivePassword(password,salt){
  if(!crypto.subtle) throw new Error("Password setup needs a modern browser. Please open this site in Chrome, Edge or Opera.");
  const enc=new TextEncoder();
  const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
  return await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:180000,hash:"SHA-256"},key,256);
}
$("setupForm").addEventListener("submit",async e=>{
  e.preventDefault();$("setupError").textContent="";
  const p=$("newPassword").value,c=$("confirmPassword").value;
  if(p.length<6){$("setupError").textContent="Please choose at least 6 characters.";return;}
  if(p!==c){$("setupError").textContent="Those passwords do not match. Try again.";return;}
  try{
    const salt=crypto.getRandomValues(new Uint8Array(16));
    const hash=await derivePassword(p,salt);
    localStorage.setItem(AUTH_KEY,JSON.stringify({salt:bytesToBase64(salt),hash:bytesToBase64(hash)}));
    $("setupForm").reset();showAuth();toast("Password created","Your journal is ready whenever you are.");
  }catch(err){$("setupError").textContent=err.message||"Could not save your password.";}
});
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();$("loginError").textContent="";
  try{
    const auth=getAuth();if(!auth){showAuth();return;}
    const hash=await derivePassword($("loginPassword").value,base64ToBytes(auth.salt));
    const actual=new Uint8Array(hash),expected=base64ToBytes(auth.hash);
    let diff=actual.length^expected.length;for(let i=0;i<Math.min(actual.length,expected.length);i++)diff|=actual[i]^expected[i];
    if(diff!==0){$("loginError").textContent="That password doesn't match. Please try again.";return;}
    sessionStorage.setItem(SESSION_KEY,"yes");$("loginForm").reset();showApp();
  }catch(err){$("loginError").textContent=err.message||"Unable to verify password.";}
});

async function verifyPassword(candidate){
  const auth=getAuth();if(!auth)return false;
  const hash=await derivePassword(candidate,base64ToBytes(auth.salt));
  const actual=new Uint8Array(hash),expected=base64ToBytes(auth.hash);
  let diff=actual.length^expected.length;
  for(let i=0;i<Math.min(actual.length,expected.length);i++)diff|=actual[i]^expected[i];
  return diff===0;
}
$("passwordBtn").addEventListener("click",()=>{
  $("changePasswordForm").reset();$("passwordError").textContent="";
  $("passwordOverlay").classList.remove("hidden");
});
$("closePassword").addEventListener("click",()=>$("passwordOverlay").classList.add("hidden"));
$("passwordOverlay").addEventListener("click",e=>{if(e.target===$("passwordOverlay"))$("passwordOverlay").classList.add("hidden");});
$("changePasswordForm").addEventListener("submit",async e=>{
  e.preventDefault();$("passwordError").textContent="";
  const current=$("currentPassword").value;
  const next=$("replacementPassword").value;
  const confirm=$("confirmReplacement").value;
  if(next.length<6){$("passwordError").textContent="Please use at least 6 characters.";return;}
  if(next!==confirm){$("passwordError").textContent="The new passwords do not match.";return;}
  try{
    if(!(await verifyPassword(current))){$("passwordError").textContent="Your current password is incorrect.";return;}
    const salt=crypto.getRandomValues(new Uint8Array(16));
    const hash=await derivePassword(next,salt);
    localStorage.setItem(AUTH_KEY,JSON.stringify({salt:bytesToBase64(salt),hash:bytesToBase64(hash)}));
    $("passwordOverlay").classList.add("hidden");
    $("changePasswordForm").reset();
    toast("Password updated ♡","Your new password is ready to use next time.");
  }catch(err){$("passwordError").textContent=err.message||"Could not update your password.";}
});

function showApp(){authScreen.classList.add("hidden");app.classList.remove("hidden");initYears();renderPage(selectedDate);unlockedBefore=new Set(getUnlocked());}
function key(date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;}
function entryKey(date){return STORE+"entry:"+key(date);}
function getEntry(date){try{return JSON.parse(localStorage.getItem(entryKey(date)))||{body:"",items:[]};}catch{return{body:"",items:[]};}}
function isLeap(y){return new Date(y,1,29).getMonth()===1;}
function yearDays(y){return isLeap(y)?366:365;}
function dayNum(d){return Math.floor((d-new Date(d.getFullYear(),0,0))/86400000);}
function promptFor(d){let h=2166136261;for(const ch of key(d))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return PROMPTS[h%PROMPTS.length];}
function allEntries(){const list=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(STORE+"entry:")){try{const date=k.slice((STORE+"entry:").length),e=JSON.parse(localStorage.getItem(k));if((e.body||"").trim().split(/\s+/).filter(Boolean).length>=20)list.push({date,...e});}catch{}}}return list;}
function savePage(show=true){
  const old=getEntry(selectedDate),data={body:$("entryBody").value,items:old.items||[]};
  try{localStorage.setItem(entryKey(selectedDate),JSON.stringify(data));if(show){$("saveStatus").textContent="PAGE SAVED ♡";setTimeout(()=>$("saveStatus").textContent="A LITTLE STORY, EVERY DAY.",1700);}checkAchievements();}
  catch{alert("Your browser storage is full. Try using smaller photos.");}
}
function getStats(){
  const entries=allEntries(),dates=entries.map(e=>e.date).sort(),set=new Set(dates);
  let streak=0,cursor=new Date();cursor.setHours(0,0,0,0);
  while(set.has(key(cursor))){streak++;cursor.setDate(cursor.getDate()-1);}
  // Also calculate the longest consecutive run, so achievements remain earned.
  let longest=0,run=0,prev=null;
  for(const value of dates){const d=new Date(value+"T12:00:00");if(prev){const diff=(d-prev)/86400000;run=diff===1?run+1:1;}else run=1;longest=Math.max(longest,run);prev=d;}
  const months=[],fullYears=[];
  const byMonth=new Map(),byYear=new Map();
  for(const value of dates){const y=value.slice(0,4),m=value.slice(5,7);if(!byMonth.has(y+"-"+m))byMonth.set(y+"-"+m,new Set());byMonth.get(y+"-"+m).add(Number(value.slice(8,10)));if(!byYear.has(y))byYear.set(y,new Set());byYear.get(y).add(value);}
  for(const [ym,days] of byMonth){const [y,m]=ym.split("-").map(Number);const count=new Date(y,m,0).getDate();if(days.size===count)months.push(m.toString().padStart(2,"0"));}
  for(const [y,days] of byYear)if(days.size===yearDays(Number(y)))fullYears.push(y);
  return{total:entries.length,streak:Math.max(streak,longest),months,fullYears};
}
function getUnlocked(){const s=getStats(),ids=[];let index=0;for(const cat of ACHIEVEMENTS)for(const a of cat.items){if(a[3](s))ids.push(String(index));index++;}return ids;}
function checkAchievements(){
  const current=getUnlocked();const fresh=current.filter(id=>!unlockedBefore.has(id));
  if(fresh.length){const achievement=achievementById(fresh[0]);toast("Achievement unlocked ♡",achievement[1]);}
  unlockedBefore=new Set(current);
}
function achievementById(id){let i=0;for(const cat of ACHIEVEMENTS)for(const a of cat.items){if(String(i)===String(id))return a;i++;}return null;}
function renderPage(date){
  selectedDate=new Date(date.getFullYear(),date.getMonth(),date.getDate());
  const y=selectedDate.getFullYear(),m=selectedDate.getMonth(),d=selectedDate.getDate(),n=dayNum(selectedDate),total=yearDays(y);
  $("dailyPrompt").textContent=promptFor(selectedDate);$("monthName").textContent=selectedDate.toLocaleString("en-US",{month:"long"});
  $("dayNumber").textContent=String(d).padStart(2,"0");$("yearLabel").textContent=y;
  $("weekdayLabel").textContent="A LITTLE DAILY REFLECTION · "+selectedDate.toLocaleString("en-US",{weekday:"long"}).toUpperCase();
  $("dayOfYear").textContent=String(n).padStart(3,"0");$("totalDays").textContent="/ "+total;
  $("pageNumber").textContent=`NO. ${String(n).padStart(3,"0")} — ${y}`;
  $("archiveYear").textContent=y+" ARCHIVE";$("daysCount").textContent=total+" DAYS";$("topYear").textContent=y;
  $("yearSelect").value=y;document.querySelectorAll(".month-link").forEach((el,i)=>el.classList.toggle("active",i===m));
  const activeMonth=document.querySelector(".month-link.active");
  if(activeMonth && window.matchMedia("(max-width: 850px)").matches) activeMonth.scrollIntoView({block:"nearest",inline:"center",behavior:"smooth"});
  const e=getEntry(selectedDate);$("entryBody").value=e.body||"";renderItems(e.items||[]);
}
function initYears(){for(let y=2027;y<=Math.max(2045,new Date().getFullYear()+5);y++){const o=document.createElement("option");o.value=y;o.textContent=y;$("yearSelect").appendChild(o);} $("yearSelect").value=selectedDate.getFullYear();}
monthNames.forEach((name,i)=>{const b=document.createElement("button");b.className="month-link";b.innerHTML=`${String(i+1).padStart(2,"0")} <span>${name}</span>`;b.addEventListener("click",()=>{savePage(false);renderPage(new Date(selectedDate.getFullYear(),i,1));});$("monthNav").appendChild(b);});
$("yearSelect").addEventListener("change",()=>{savePage(false);const y=Number($("yearSelect").value),m=selectedDate.getMonth();renderPage(new Date(y,m,Math.min(selectedDate.getDate(),new Date(y,m+1,0).getDate())));});
$("prevDay").addEventListener("click",()=>{savePage(false);const d=new Date(selectedDate);d.setDate(d.getDate()-1);renderPage(d);});
$("nextDay").addEventListener("click",()=>{savePage(false);const d=new Date(selectedDate);d.setDate(d.getDate()+1);renderPage(d);});
$("brandHome").addEventListener("click",e=>{e.preventDefault();savePage(false);renderPage(new Date(2027,0,1));});
$("saveBtn").addEventListener("click",()=>savePage(true));$("entryBody").addEventListener("input",()=>savePage(false));
$("logoutBtn").addEventListener("click",()=>{savePage(false);sessionStorage.removeItem(SESSION_KEY);app.classList.add("hidden");showAuth();});
function toast(title,message){const t=$("toast");t.innerHTML=`<strong>${title}</strong>${message}`;t.classList.remove("hidden");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.add("hidden"),3500);}
function renderAchievements(){
  const unlocked=getUnlocked();$("unlockedCount").textContent=unlocked.length;
  const total=ACHIEVEMENTS.reduce((n,c)=>n+c.items.length,0);$("totalAchievements").textContent=total;
  const list=$("achievementList");list.innerHTML="";let i=0;
  for(const cat of ACHIEVEMENTS){const heading=document.createElement("div");heading.className="achievement-category";heading.textContent=cat.category;list.appendChild(heading);
    for(const a of cat.items){const yes=unlocked.includes(String(i));const card=document.createElement("div");card.className="achievement-card"+(yes?" unlocked":"");
      card.innerHTML=`<div class="achievement-icon">${a[0]}</div><div class="achievement-info"><strong>${a[1]}</strong><small>${a[2]}</small></div><span class="achievement-status">${yes?"UNLOCKED":"LOCKED"}</span>`;list.appendChild(card);i++;}}
}
$("achievementsBtn").addEventListener("click",()=>{renderAchievements();$("achievementOverlay").classList.remove("hidden");});
$("closeAchievements").addEventListener("click",()=>$("achievementOverlay").classList.add("hidden"));
$("achievementOverlay").addEventListener("click",e=>{if(e.target===$("achievementOverlay"))$("achievementOverlay").classList.add("hidden");});

function updateItems(items){const e=getEntry(selectedDate);e.items=items;localStorage.setItem(entryKey(selectedDate),JSON.stringify(e));}
function renderItems(items){const layer=$("canvasItems");layer.innerHTML="";items.forEach(item=>{const el=document.createElement("div");el.className="placed-item "+(item.type==="image"?"image-item":"sticker-item");el.dataset.id=item.id;el.style.left=item.x+"%";el.style.top=item.y+"%";el.style.width=item.width+"px";
  if(item.type==="image"){const img=document.createElement("img");img.src=item.src;img.alt="Journal decoration";el.appendChild(img);const rz=document.createElement("span");rz.className="resize-handle";el.appendChild(rz);}else el.append(document.createTextNode(item.value));
  const del=document.createElement("button");del.className="delete-item";del.type="button";del.textContent="×";del.addEventListener("click",()=>{const e=getEntry(selectedDate);updateItems(e.items.filter(x=>x.id!==item.id));renderItems(getEntry(selectedDate).items);});el.appendChild(del);layer.appendChild(el);enableDrag(el,item);});}
function addItem(item){const e=getEntry(selectedDate);e.items.push(item);updateItems(e.items);renderItems(e.items);}
$("addImageBtn").addEventListener("click",()=>$("imageInput").click());
$("imageInput").addEventListener("change",e=>{const file=e.target.files[0];if(!file)return;if(file.size>2*1024*1024){alert("Please choose a photo smaller than 2 MB.");e.target.value="";return;}const reader=new FileReader();reader.onload=()=>addItem({id:crypto.randomUUID(),type:"image",src:reader.result,x:50,y:50,width:160});reader.readAsDataURL(file);e.target.value="";});
document.querySelectorAll(".sticker-btn").forEach(b=>b.addEventListener("click",()=>addItem({id:crypto.randomUUID(),type:"sticker",value:b.dataset.sticker,x:50,y:50,width:70})));
function enableDrag(el,item){let sx,sy,l,t,w,mode;el.addEventListener("pointerdown",e=>{if(e.target.classList.contains("delete-item"))return;e.preventDefault();el.setPointerCapture(e.pointerId);const r=$("paper").getBoundingClientRect();sx=e.clientX;sy=e.clientY;l=item.x;t=item.y;w=item.width;mode=e.target.classList.contains("resize-handle")?"resize":"move";});
 el.addEventListener("pointermove",e=>{if(!mode)return;const r=$("paper").getBoundingClientRect();if(mode==="move"){item.x=Math.max(0,Math.min(100,l+(e.clientX-sx)/r.width*100));item.y=Math.max(0,Math.min(100,t+(e.clientY-sy)/r.height*100));el.style.left=item.x+"%";el.style.top=item.y+"%";}else{item.width=Math.max(35,Math.min(480,w+e.clientX-sx));el.style.width=item.width+"px";}});
 el.addEventListener("pointerup",()=>{if(!mode)return;mode=null;const e=getEntry(selectedDate),idx=e.items.findIndex(x=>x.id===item.id);if(idx>=0){e.items[idx]=item;updateItems(e.items);}});}
if(sessionStorage.getItem(SESSION_KEY)==="yes"&&getAuth())showApp();else showAuth();


// Show/hide password controls for setup, login and password changes.
document.querySelectorAll(".password-eye").forEach(button=>{
  button.addEventListener("click",()=>{
    const input=document.getElementById(button.dataset.passwordTarget);
    if(!input)return;
    const showing=input.type==="password";
    input.type=showing?"text":"password";
    button.textContent=showing?"🙈":"👁";
    button.setAttribute("aria-label",showing?"Hide password":"Show password");
    button.setAttribute("title",showing?"Hide password":"Show password");
  });
});

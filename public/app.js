// Love Calculator — client. Calls the backend API; falls back to an identical
// local calculation if offline so the two-step flow always works.
console.log("%c[LoveCalc] app.js v2 loaded ✓", "color:#FF4D6D;font-weight:bold");

const GENDERS = ["Male", "Female", "Non-binary", "Other"];

// ---- mirrored deterministic calc (offline fallback, matches lib/calc.js) ----
function normalizeName(raw){return String(raw??"").trim().toLowerCase().replace(/[^a-z]/g,"");}
function asciiSum(n){let s=0;for(const c of n)s+=c.charCodeAt(0);return s;}
function nameScore(rawA,rawB){
  let a=asciiSum(normalizeName(rawA)),b=asciiSum(normalizeName(rawB));
  if(a===0)for(const c of String(rawA??""))a+=c.codePointAt(0);
  if(b===0)for(const c of String(rawB??""))b+=c.codePointAt(0);
  return ((a+b)+((a*b)%101))%101;
}
function ageScore(x,y){return Math.max(0,100-Math.abs(Number(x)-Number(y))*5);}
function genderScore(g1,g2){return g1===g2?88:92;}
function calcLocal(A,B){
  const raw=0.5*nameScore(A.name,B.name)+0.3*ageScore(A.age,B.age)+0.2*genderScore(A.gender,B.gender);
  return Math.max(0,Math.min(100,Math.round(raw)));
}
function tierOf(s){return s<=20?"0-20":s<=40?"21-40":s<=60?"41-60":s<=80?"61-80":"81-100";}
const TIER_MSG={
  "0-20":"It's a tough match. Maybe just friends?",
  "21-40":"There's potential, but work on communication.",
  "41-60":"A balanced connection. Nurture it.",
  "61-80":"Strong chemistry! You complement each other.",
  "81-100":"A perfect match! Soulmates detected.",
};
function buildMessage(a,b,s){return `${a.trim()} and ${b.trim()}: ${TIER_MSG[tierOf(s)]}`;}

// ---------------------------- DOM helpers ----------------------------
const $ = (id) => document.getElementById(id);
const els = {
  step1:$("step1"), step2:$("step2"), calc:$("calcBtn"),
  share:$("shareBtn"), again:$("againBtn"),
  score:$("scoreText"), names:$("namesText"), msg:$("messageText"),
  tier:$("tierBadge"), heart:document.querySelector(".heart"),
};
const inputs = {
  nameA:$("nameA"), ageA:$("ageA"), genderA:$("genderA"),
  nameB:$("nameB"), ageB:$("ageB"), genderB:$("genderB"),
};

const NAME_RE=/^[A-Za-z][A-Za-z\s'-]*$/;
function readUser(suffix){
  return {
    name:inputs["name"+suffix].value,
    age:inputs["age"+suffix].value,
    gender:inputs["gender"+suffix].value,
  };
}
// Validate one user; returns { name, meta } error strings ("" = ok).
function userErrors(u){
  const name=String(u.name).trim();
  const age=Number(u.age);
  const e={name:"",meta:""};
  if(!name) e.name="Please enter a name 💛";
  else if(name.length>40 || !NAME_RE.test(name)) e.name="Letters, spaces, - and ' only";
  if(!u.gender) e.meta="Pick an age (18–100) and gender";
  else if(!Number.isInteger(age)||age<18||age>100) e.meta="Age must be 18–100";
  return e;
}
function setErr(suffix){
  const e=userErrors(readUser(suffix));
  $("errName"+suffix).textContent=e.name;
  $("errMeta"+suffix).textContent=e.meta;
  inputs["name"+suffix].classList.toggle("invalid",!!e.name);
  inputs["age"+suffix].classList.toggle("invalid",!!e.meta);
  inputs["gender"+suffix].classList.toggle("invalid",!!e.meta);
  return !e.name && !e.meta;
}
// Live: clear a field's error as the user fixes it (never disables the button).
Object.values(inputs).forEach(el=>el.addEventListener("input",()=>{
  ["A","B"].forEach(s=>{ if(!$("errName"+s).textContent && !$("errMeta"+s).textContent) return; setErr(s); });
}));

// ---------------------------- result state ----------------------------
let last=null;

function tierColor(t){
  return {"0-20":"#9aa7d0","21-40":"#b79ced","41-60":"#ff9ecb","61-80":"#ff77a6","81-100":"#ff4d7e"}[t]||"#ff4d7e";
}

function countUp(target){
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce||document.hidden){els.score.textContent=target+"%";return;}
  const start=performance.now(),dur=1200;
  function frame(now){
    const p=Math.min(1,(now-start)/dur);
    const eased=1-Math.pow(1-p,3);
    els.score.textContent=Math.round(target*eased)+"%";
    if(p<1)requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // Safety net: if rAF is throttled (e.g. tab backgrounded), land on the real value.
  setTimeout(()=>{els.score.textContent=target+"%";},dur+100);
}

function confetti(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const emojis=["💖","💕","✨","💘","🌸"];
  for(let i=0;i<26;i++){
    const c=document.createElement("div");
    c.className="confetti";c.textContent=emojis[i%emojis.length];
    c.style.left=(Math.random()*100)+"%";
    c.style.animationDuration=(1.8+Math.random()*1.6)+"s";
    c.style.animationDelay=(Math.random()*0.4)+"s";
    document.body.appendChild(c);
    setTimeout(()=>c.remove(),3800);
  }
}

function showResult(r){
  last=r;
  const color=tierColor(r.tier);
  els.heart.style.color=color;
  els.heart.style.filter=`drop-shadow(0 10px 18px ${color}66)`;
  els.tier.textContent=r.tier+"%";
  els.names.textContent=`${r.names.a} ❤ ${r.names.b}`;
  els.msg.textContent=r.message;
  els.step1.classList.add("hidden");
  els.step2.classList.remove("hidden");
  els.step2.style.animation="none"; void els.step2.offsetWidth;
  els.step2.style.animation="";
  els.score.textContent="0%";
  countUp(r.score);
  if(r.score>=81)setTimeout(confetti,500);
  if(navigator.vibrate)navigator.vibrate(30);
}

async function calculate(){
  // Always clickable — validate here and give feedback instead of disabling.
  const okA=setErr("A"), okB=setErr("B");
  if(!okA||!okB){
    els.calc.classList.remove("shake"); void els.calc.offsetWidth;
    els.calc.classList.add("shake");
    if(navigator.vibrate)navigator.vibrate([20,40,20]);
    return;
  }
  const userA=readUser("A"),userB=readUser("B");
  let r;
  try{
    const res=await fetch("/api/calculate",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({userA,userB}),
    });
    if(!res.ok)throw new Error("bad status");
    r=await res.json();
  }catch{
    // Offline fallback — identical deterministic result.
    const score=calcLocal(userA,userB);
    r={score,tier:tierOf(score),message:buildMessage(userA.name,userB.name,score),
       names:{a:userA.name.trim(),b:userB.name.trim()}};
  }
  showResult(r);
}

function reset(){
  els.step2.classList.add("hidden");
  els.step1.classList.remove("hidden");
}

async function share(){
  if(!last)return;
  const text=`💘 ${last.message} (${last.score}%) — via Love Calculator`;
  const data={title:"Love Calculator 💘",text,url:location.href};
  try{
    if(navigator.share){await navigator.share(data);return;}
    await navigator.clipboard.writeText(`${text}\n${location.href}`);
    els.share.textContent="Copied! 💕";
    setTimeout(()=>els.share.textContent="Share 💌",1600);
  }catch{/* user cancelled */}
}

els.calc.addEventListener("click",calculate);
els.share.addEventListener("click",share);
els.again.addEventListener("click",reset);
els.calc.addEventListener("animationend",()=>els.calc.classList.remove("shake"));

// background floating hearts
(function hearts(){
  const wrap=$("bgHearts"),set=["💗","💕","💖","🌸"];
  for(let i=0;i<14;i++){
    const s=document.createElement("span");
    s.textContent=set[i%set.length];
    s.style.left=(Math.random()*100)+"%";
    s.style.fontSize=(16+Math.random()*22)+"px";
    s.style.animationDuration=(7+Math.random()*8)+"s";
    s.style.animationDelay=(Math.random()*8)+"s";
    wrap.appendChild(s);
  }
})();

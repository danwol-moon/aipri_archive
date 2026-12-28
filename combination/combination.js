const CONFIG={spreadsheetId:"1SmwOlhhrLwNX96qV6PG7xRR-xCkoQA2Zux5spxjVQkY",sheetName:"파츠",apiUrl:"https://script.google.com/macros/s/AKfycbwqpWvfG6O4Tqw32nOXj8P126q0z1iAuD9YikB4CBKX8VqNPpsQF7lh9og6kNGLmI8U/exec"};
const CATEGORIES=[
 {label:"피부색",aliases:["스킨 컬러","피부색"]},
 {label:"앞머리",aliases:["앞머리"]},
 {label:"뒷머리",aliases:["뒷머리"]},
 {label:"헤어컬러",aliases:["헤어 컬러","헤어컬러"]},
 {label:"아이컬러",aliases:["아이 컬러","아이컬러"]},
 {label:"브릿지",aliases:["매쉬 타입","메쉬 타입","브릿지"]},
 {label:"브릿지 컬러",aliases:["매쉬 컬러","메쉬 컬러","브릿지 컬러"]},
 {label:"헤어데코",aliases:["헤어 데코","헤어데코"]},
 {label:"메이크업",aliases:["메이크업"]},
 {label:"원포인트",aliases:["원 포인트","원포인트"]},
 {label:"오네가이 주얼",aliases:["오네가이 주얼","오네가이쥬얼","팩트","브레스"]}
];
let parts=[];
let selected={};
let activeCategory=0;
const $=id=>document.getElementById(id);
function norm(v){return String(v??"").trim().toLowerCase().replace(/[\s·/_-]/g,"")}
function normalizeUrl(value){
 let v=String(value??"").trim();
 const m=v.match(/^=IMAGE\(\s*["']([^"']+)["']/i);
 if(m)v=m[1];
 v=v.replace(/^http:\/\/aipri\.co\.kr\//i,"https://aipri.co.kr/");
 const drive=v.match(/drive\.google\.com\/file\/d\/([\w-]+)/i)||v.match(/[?&]id=([\w-]+)/i);
 if(drive)v="https://drive.google.com/thumbnail?id="+encodeURIComponent(drive[1])+"&sz=w1200";
 return v;
}
function jsonp(url){
 return new Promise((resolve,reject)=>{
  const cb="__combination_"+Date.now()+"_"+Math.random().toString(36).slice(2);
  const script=document.createElement("script");
  const timer=setTimeout(()=>{cleanup();reject(new Error("데이터 요청 시간이 초과됐어요."))},15000);
  function cleanup(){clearTimeout(timer);delete window[cb];script.remove()}
  window[cb]=data=>{cleanup();resolve(data)};
  script.onerror=()=>{cleanup();reject(new Error("파츠 데이터를 불러오지 못했어요."))};
  url.searchParams.set("callback",cb);url.searchParams.set("t",Date.now());script.src=url.toString();document.head.appendChild(script);
 });
}
async function loadParts(){
 try{
  const url=new URL(CONFIG.apiUrl);url.searchParams.set("action","sheet");url.searchParams.set("sheet",CONFIG.sheetName);
  let data=await jsonp(url);
  if(!data?.ok||!Array.isArray(data.rows))throw new Error(data?.message||"시트 응답이 올바르지 않아요.");
  let rows=data.rows.map(r=>Array.isArray(r)?r:[]);
  const first=(rows[0]||[]).map(v=>String(v??"").trim().toLowerCase());
  if(first.some(v=>["id","카테고리","category","이름","name"].includes(v)))rows.shift();
  parts=rows.filter(r=>String(r[0]??"").trim()).map(r=>({
   id:String(r[0]??"").trim(),category:String(r[1]??"").trim(),name:String(r[2]??"").trim(),
   jpImage:normalizeUrl(r[4])
  }));
  renderTabs();renderPicker();
  if(!parts.length)showNotice("시트에서 파츠 데이터를 찾지 못했어요.");
 }catch(err){
  $("partPicker").innerHTML='<p class="loading">파츠 데이터를 불러오지 못했어요. 잠시 후 새로고침해주세요.</p>';
  showNotice(err.message||"데이터를 불러오지 못했어요.");
 }
}
function categoryParts(index){
 const aliases=CATEGORIES[index].aliases.map(norm);
 return parts.filter(p=>aliases.includes(norm(p.category)));
}
function renderTabs(){
 $("categoryTabs").innerHTML=CATEGORIES.map((c,i)=>'<button type="button" class="category-tab '+(i===activeCategory?"active":"")+'" data-index="'+i+'">'+c.label+'</button>').join("");
 $("categoryTabs").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{activeCategory=Number(b.dataset.index);renderTabs();renderPicker()}));
}
function renderPicker(){
 const list=categoryParts(activeCategory);
 if(!list.length){$("partPicker").innerHTML='<p class="loading">이 카테고리에 등록된 파츠가 없어요.</p>';return}
 $("partPicker").innerHTML=list.map(p=>{
  const image=p.jpImage;
  const chosen=selected[activeCategory]===p.id;
  return '<button type="button" class="part-card '+(chosen?"selected":"")+'" data-id="'+escapeAttr(p.id)+'">'+
   (image?'<img src="'+escapeAttr(image)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'<span class="no-image">일본어 이미지 없음</span>')+
   '<strong>'+escapeHtml(p.name||"이름 없음")+'</strong><small>'+(image?"日本語画像":"画像未登録")+'</small></button>';
 }).join("");
 $("partPicker").querySelectorAll(".part-card").forEach(b=>b.addEventListener("click",()=>{
  const id=b.dataset.id;
  if(selected[activeCategory]===id)delete selected[activeCategory];else selected[activeCategory]=id;
  renderPicker();renderTable();
 }));
}
function renderTable(){
 const topHeaders=CATEGORIES.slice(0,7).map(c=>"<th>"+escapeHtml(c.label)+"</th>").join("");
 const bottomHeaders=CATEGORIES.slice(7).map(c=>"<th>"+escapeHtml(c.label)+"</th>").join("");
 const cell=(index)=>{
  const part=parts.find(p=>p.id===selected[index]);
  if(!part||!part.jpImage)return '<td class="empty-slot"></td>';
  return '<td><img src="'+escapeAttr(part.jpImage)+'" alt="" loading="lazy" referrerpolicy="no-referrer"></td>';
 };
 const topCells=CATEGORIES.slice(0,7).map((c,i)=>cell(i)).join("");
 const bottomCells=CATEGORIES.slice(7).map((c,i)=>cell(i+7)).join("");
 $("combinationTable").innerHTML="<thead><tr>"+topHeaders+"</tr></thead><tbody><tr>"+topCells+"</tr><tr>"+bottomHeaders+'<th colspan="3">요청 사항</th></tr><tr>'+bottomCells+'<td class="request-cell" colspan="3" contenteditable="true" aria-label="요청 사항 입력"></td></tr></tbody>';
 const count=Object.keys(selected).length;
 $("selectionCount").textContent=count+" / "+CATEGORIES.length+" 선택";
}
function showNotice(message){$("notice").textContent=message||""}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function escapeAttr(v){return escapeHtml(v)}
$("clearButton").addEventListener("click",()=>{selected={};renderPicker();renderTable();showNotice("선택한 파츠를 모두 해제했어요.")});
renderTable();loadParts();

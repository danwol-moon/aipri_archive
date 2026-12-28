const CONFIG={spreadsheetId:"1SmwOlhhrLwNX96qV6PG7xRR-xCkoQA2Zux5spxjVQkY",sheetName:"파츠",apiUrl:"https://script.google.com/macros/s/AKfycbwqpWvfG6O4Tqw32nOXj8P126q0z1iAuD9YikB4CBKX8VqNPpsQF7lh9og6kNGLmI8U/exec"};
const CATEGORIES=[
 {label:"눈매",aliases:["눈매","아이 타입","아이타입","아이 메이크"]},
 {label:"보이스",aliases:["보이스","목소리"]},
 {label:"피부색",aliases:["스킨 컬러","피부색"]},
 {label:"앞머리",aliases:["앞머리"]},
 {label:"뒷머리",aliases:["뒷머리"]},
 {label:"헤어컬러",aliases:["헤어 컬러","헤어컬러"]},
 {label:"아이컬러",aliases:["아이 컬러","아이컬러"]},
 {label:"브릿지",aliases:["매쉬 타입","메쉬 타입","브릿지"]},
 {label:"브릿지 컬러",aliases:["매쉬 컬러","메쉬 컬러","브릿지 컬러"]},
 {label:"헤어 데코",aliases:["헤어 데코","헤어데코"]},
 {label:"메이크업",aliases:["메이크업"]},
 {label:"원 포인트",aliases:["원 포인트","원포인트"]},
 {label:"브레스/오네가이 주얼",aliases:["오네가이 주얼","오네가이쥬얼","브레스","팩트","브레스/팩트"]}
];
const STORAGE_KEY="aipri_archive_combination_tables_v2";
let parts=[],selected={},activeCategory=0,editingTableId="";
const $=id=>document.getElementById(id);
function norm(v){return String(v??"").trim().toLowerCase().replace(/[\s·/_-]/g,"")}
function normalizeUrl(value){
 let v=String(value??"").trim();const m=v.match(/^=IMAGE\(\s*["']([^"']+)["']/i);if(m)v=m[1];
 v=v.replace(/^http:\/\/aipri\.co\.kr\//i,"https://aipri.co.kr/");
 const drive=v.match(/drive\.google\.com\/file\/d\/([\w-]+)/i)||v.match(/[?&]id=([\w-]+)/i);
 if(drive)v="https://drive.google.com/thumbnail?id="+encodeURIComponent(drive[1])+"&sz=w1200";
 return v;
}
function jsonp(url){return new Promise((resolve,reject)=>{const cb="__combination_"+Date.now()+"_"+Math.random().toString(36).slice(2),script=document.createElement("script"),timer=setTimeout(()=>{cleanup();reject(new Error("데이터 요청 시간이 초과됐어요."))},15000);function cleanup(){clearTimeout(timer);delete window[cb];script.remove()}window[cb]=data=>{cleanup();resolve(data)};script.onerror=()=>{cleanup();reject(new Error("파츠 데이터를 불러오지 못했어요."))};url.searchParams.set("callback",cb);url.searchParams.set("t",Date.now());script.src=url.toString();document.head.appendChild(script)})}
async function loadParts(){try{const url=new URL(CONFIG.apiUrl);url.searchParams.set("action","sheet");url.searchParams.set("sheet",CONFIG.sheetName);const data=await jsonp(url);if(!data?.ok||!Array.isArray(data.rows))throw new Error(data?.message||"시트 응답이 올바르지 않아요.");let rows=data.rows.map(r=>Array.isArray(r)?r:[]);const first=(rows[0]||[]).map(v=>String(v??"").trim().toLowerCase());if(first.some(v=>["id","카테고리","category","이름","name"].includes(v)))rows.shift();parts=rows.filter(r=>String(r[0]??"").trim()).map(r=>({id:String(r[0]??"").trim(),category:String(r[1]??"").trim(),name:String(r[2]??"").trim(),jpImage:normalizeUrl(r[4])}));renderTabs();renderPicker();renderTable();if(!parts.length)showNotice("시트에서 파츠 데이터를 찾지 못했어요.")}catch(err){$("partPicker").innerHTML='<p class="loading">파츠 데이터를 불러오지 못했어요. 잠시 후 새로고침해주세요.</p>';showNotice(err.message||"데이터를 불러오지 못했어요.")}}
function categoryParts(index){const aliases=CATEGORIES[index].aliases.map(norm);return parts.filter(p=>aliases.includes(norm(p.category))&&p.jpImage)}
function renderTabs(){$("categoryTabs").innerHTML=CATEGORIES.map((c,i)=>'<button type="button" class="category-tab '+(i===activeCategory?"active":"")+'" data-index="'+i+'">'+escapeHtml(c.label)+'</button>').join("");$("categoryTabs").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>activateCategory(Number(b.dataset.index),true)))}
function activateCategory(index,scroll){activeCategory=index;renderTabs();renderPicker();if(scroll)$("partPicker").scrollIntoView({behavior:"smooth",block:"nearest"})}
function renderPicker(){const list=categoryParts(activeCategory);if(!list.length){$("partPicker").innerHTML='<p class="loading">이 카테고리에 등록된 일본어 이미지 파츠가 없어요.</p>';return}$("partPicker").innerHTML=list.map(p=>'<button type="button" class="part-card '+(selected[activeCategory]===p.id?"selected":"")+'" data-id="'+escapeAttr(p.id)+'"><img src="'+escapeAttr(p.jpImage)+'" alt="" loading="lazy" referrerpolicy="no-referrer"><strong>'+escapeHtml(p.name||"이름 없음")+'</strong><small>日本語画像</small></button>').join("");$("partPicker").querySelectorAll(".part-card").forEach(b=>b.addEventListener("click",()=>{const id=b.dataset.id;if(selected[activeCategory]===id)delete selected[activeCategory];else selected[activeCategory]=id;renderPicker();renderTable()}))}
function renderTable(){const table=$("combinationTable");const top=CATEGORIES.slice(0,9),bottom=CATEGORIES.slice(9);const head=top.map((c,i)=>'<th scope="col">'+escapeHtml(c.label)+'</th>').join("");const topCells=top.map((c,i)=>slotCell(i)).join("");const bottomHeads=bottom.map((c,i)=>'<th scope="col">'+escapeHtml(c.label)+'</th>').join("");const bottomCells=bottom.map((c,i)=>slotCell(i+9)).join("");table.innerHTML="<thead><tr>"+head+"</tr></thead><tbody><tr>"+topCells+"</tr><tr>"+bottomHeads+'<th colspan="5">요청 사항</th></tr><tr>'+bottomCells+'<td class="request-cell" colspan="5" contenteditable="true" data-request="true" aria-label="요청 사항 입력">'+escapeHtml(table.dataset.request||"")+"</td></tr></tbody>";table.querySelectorAll(".empty-slot,.part-slot").forEach(cell=>cell.addEventListener("click",()=>activateCategory(Number(cell.dataset.category),true)));$("selectionCount").textContent=Object.keys(selected).length+" / "+CATEGORIES.length+" 선택"}
function slotCell(index){const p=parts.find(x=>x.id===selected[index]);if(!p||!p.jpImage)return '<td class="empty-slot" data-category="'+index+'" tabindex="0" role="button" aria-label="'+escapeAttr(CATEGORIES[index].label)+' 파츠 선택"><span>＋</span></td>';return '<td class="part-slot" data-category="'+index+'" tabindex="0" role="button" aria-label="'+escapeAttr(CATEGORIES[index].label)+' 파츠 변경"><img src="'+escapeAttr(p.jpImage)+'" alt="" loading="lazy" referrerpolicy="no-referrer"></td>'}
function getRequest(){return $("combinationTable").querySelector("[data-request]")?.innerText||""}
function showNotice(message){$("notice").textContent=message||""}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function escapeAttr(v){return escapeHtml(v)}
function readSaved(){try{const x=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");return Array.isArray(x)?x:[]}catch(e){return []}}
function writeSaved(list){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(list));return true}catch(e){showNotice("브라우저 저장 공간이 부족해 저장하지 못했어요.");return false}}
function refreshSavedOptions(selectId){const list=readSaved();$("savedTables").innerHTML='<option value="">저장된 표 선택</option>'+list.map(x=>'<option value="'+escapeAttr(x.id)+'">'+escapeHtml(x.name)+'</option>').join("");if(selectId)$("savedTables").value=selectId}
function saveTable(){const name=$("tableName").value.trim();if(!name){showNotice("표 이름을 입력해주세요.");$("tableName").focus();return}const list=readSaved(),id=editingTableId||("table_"+Date.now());const data={id,name,selected:{...selected},request:getRequest(),updatedAt:new Date().toISOString()};const index=list.findIndex(x=>x.id===id);if(index>=0)list[index]=data;else list.push(data);if(!writeSaved(list))return;editingTableId=id;refreshSavedOptions(id);showNotice("「"+name+"」 파츠표를 저장했어요. 이후 수정 후 다시 저장하면 덮어씁니다.")}
function loadTable(){const id=$("savedTables").value;if(!id){showNotice("불러올 파츠표를 선택해주세요.");return}const item=readSaved().find(x=>x.id===id);if(!item)return;selected={...item.selected};editingTableId=item.id;$("tableName").value=item.name;$("combinationTable").dataset.request=item.request||"";renderPicker();renderTable();showNotice("「"+item.name+"」 파츠표를 불러왔어요. 수정한 뒤 저장하면 변경 내용이 반영됩니다.")}
function deleteTable(){const id=$("savedTables").value;if(!id){showNotice("삭제할 파츠표를 선택해주세요.");return}const item=readSaved().find(x=>x.id===id);if(!item)return;if(!confirm("「"+item.name+"」 파츠표를 삭제할까요?"))return;writeSaved(readSaved().filter(x=>x.id!==id));if(editingTableId===id)editingTableId="";refreshSavedOptions();showNotice("파츠표를 삭제했어요.")}
async function exportImage(){if(typeof window.html2canvas!=="function"){showNotice("이미지 저장 기능을 불러오지 못했어요. 새로고침 후 다시 시도해주세요.");return}const node=$("tableCapture");const request=$("combinationTable").querySelector("[data-request]");if(request)request.setAttribute("data-export-text",request.innerText);try{const canvas=await html2canvas(node,{backgroundColor:"#eaf2fc",scale:2,useCORS:true,allowTaint:false,logging:false});const link=document.createElement("a");const safe=($("tableName").value.trim()||"파츠표").replace(/[\\/:*?"<>|]/g,"_");link.download=safe+".png";link.href=canvas.toDataURL("image/png");link.click();showNotice("파츠표 이미지를 저장했어요.")}catch(e){showNotice("이미지 저장에 실패했어요. 이미지 서버의 접근 허용 여부를 확인해주세요.")}}
$("clearButton").addEventListener("click",()=>{selected={};$("combinationTable").dataset.request="";renderPicker();renderTable();showNotice("선택한 파츠를 모두 해제했어요.")});
$("saveButton").addEventListener("click",saveTable);$("loadButton").addEventListener("click",loadTable);$("deleteButton").addEventListener("click",deleteTable);$("exportButton").addEventListener("click",exportImage);
$("savedTables").addEventListener("change",()=>{const item=readSaved().find(x=>x.id===$("savedTables").value);if(item){$("tableName").value=item.name;editingTableId=item.id}});
$("tableName").addEventListener("input",()=>{if(editingTableId){const item=readSaved().find(x=>x.id===editingTableId);if(item&&item.name!==$("tableName").value)showNotice("이름이나 내용을 수정한 뒤 현재 표 저장을 눌러주세요.")}});
refreshSavedOptions();renderTabs();renderTable();loadParts();
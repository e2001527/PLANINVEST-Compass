
import {categories,courses,quizFor} from "./courses.js";
const KEY="compass-rebuild-demo-v1", $=s=>document.querySelector(s), main=$("#main");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let db={favorites:[],recent:[],progress:{},layout:"grid",filter:"all"};
try{db=Object.assign(db,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch{}};
const pg=id=>db.progress[id]||{};
const put=(id,values)=>{db.progress[id]=Object.assign({},pg(id),values);save()};
const done=id=>pg(id).done===true;
const status=id=>done(id)?"修了":pg(id).started||pg(id).practice?"受講中":"未受講";
const cat=id=>categories.find(c=>c.id===id)||categories[0];
const byId=id=>courses.find(c=>c.id===id);
let query="",results={};
const route=()=>decodeURIComponent(location.hash.slice(1)||"home");
const crumb=(s)=>'<p class="crumb"><a href="#home">ホーム</a>　›　'+esc(s)+'</p>';
const nav=()=>{$("#folder-menu").innerHTML=categories.map(c=>'<a href="#folder/'+c.id+'">▣　'+esc(c.name)+'</a>').join("")};
const folder=c=>'<a class="folder" href="#folder/'+c.id+'"><div class="folder-icon">▣</div><div><div class="folder-name">'+esc(c.name)+'</div><div class="folder-desc">'+esc(c.description)+'</div><div class="folder-count">'+courses.filter(x=>x.cat===c.id).length+'講座　›</div></div></a>';
function courseCard(c){
const starred=db.favorites.includes(c.id), badge=status(c.id);
return '<article class="card course-card"><div class="bar"><span class="pill">'+esc(cat(c.cat).name)+'</span><span class="status '+(done(c.id)?"done":badge==="受講中"?"work":"")+'">'+badge+'</span><button data-act="star" data-id="'+c.id+'" class="star '+(starred?"is-on":"")+'" aria-label="スター切替">'+(starred?"★":"☆")+'</button></div><a href="#course/'+c.id+'"><h3>'+esc(c.title)+'</h3></a><div class="detail">'+esc(c.goal)+'</div><div class="foot"><span>◷ 約'+c.duration+'分・4問</span><a class="link" href="#course/'+c.id+'">開く ›</a></div></article>';
}
function cards(list){return '<div class="'+(db.layout==="grid"?"course-grid":"listview")+'">'+(list.map(courseCard).join("")||'<div class="empty">該当する講座はありません。</div>')+'</div>'}
function home(){
const finished=courses.filter(c=>done(c.id)).length,active=courses.filter(c=>status(c.id)==="受講中").length;
main.innerHTML='<section class="hero"><div class="eyebrow">PLANINVEST COMPASS / 学習ライブラリ</div><h1>必要な知識と操作を、自分のペースで。</h1><p class="muted">社内システム、IT、AI、コンプライアンス、宅建業法をケースと模擬演習で学習します。</p><div class="stat-row"><div class="stat"><div class="num">'+courses.length+'</div><div class="label">講座</div></div><div class="stat"><div class="num">'+active+'</div><div class="label">受講中</div></div><div class="stat"><div class="num">'+finished+'</div><div class="label">修了</div></div></div></section>'+
'<div class="callout warning small"><b>再構築デモ：</b>旧Sites版の完全移植ではありません。教材は架空事例で、正式な社内運用・法令の年度確認前です。公開ページへ個人情報を入力しないでください。</div>'+
'<section class="section"><div class="section-head"><h2>分野別フォルダ</h2><a class="link" href="#library">すべての教材 ›</a></div><div class="folder-grid">'+categories.map(folder).join("")+'</div></section>'+
'<section class="section"><div class="section-head"><h2>続きから学ぶ</h2><a href="#progress" class="link">学習記録 ›</a></div>'+cards((db.recent.length?db.recent.slice(0,4).map(byId).filter(Boolean):["cybozu","authenticator"].map(byId)))+'</section>';
}
function listing(list,title,withFolders){
let data=list.filter(c=>db.filter==="all"||(db.filter==="done"?done(c.id):db.filter==="doing"?status(c.id)==="受講中":status(c.id)==="未受講"));
main.innerHTML=crumb(title)+'<div class="eyebrow">COURSE LIBRARY</div><h1>'+esc(title)+'</h1><p class="lead">目的に合わせて分野や受講状態で教材を探せます。各講座は模擬演習と確認問題4問です。</p>'+
(withFolders?'<div class="folder-grid" style="margin-bottom:25px">'+categories.map(folder).join("")+'</div>':"")+
'<div class="controls"><div class="left">'+[["all","すべて"],["todo","未受講"],["doing","受講中"],["done","修了"]].map(x=>'<button class="chip '+(db.filter===x[0]?"active":"")+'" data-act="filter" data-value="'+x[0]+'">'+x[1]+'</button>').join("")+'</div><button class="chip" data-act="layout">'+(db.layout==="grid"?"☷ リスト表示":"▦ グリッド表示")+'</button></div><div class="section-head"><h2>講座 <span class="muted small">'+data.length+'件</span></h2></div>'+cards(data);
}
function aside(c){return '<aside class="card aside-card"><div class="eyebrow">学習ステップ</div><div class="lesson-step">01　ケースと判断資料</div><div class="lesson-step">02　模擬操作・演習</div><div class="lesson-step">03　確認問題（4問）</div><p>架空の研修用データを使用します。実務では会社の正式ルールに従ってください。</p><button class="button secondary" data-act="star" data-id="'+c.id+'">☆ スター切替</button></aside>'}
function genericSim(c){
return '<div class="sim"><div class="sim-head">判断演習 <span>架空ケース</span></div><div class="sim-body"><h3>対応を選び、確認メモを記入</h3><form id="practice" data-id="'+c.id+'">'+[c.correct,c.risk,"必要な資料を確認しないまま処理を進める"].map((x,i)=>'<label class="option"><input type="radio" name="decision" value="'+i+'"> <span>'+esc(x)+'</span></label>').join("")+'<div class="field"><label>確認・報告メモ（20文字以上）</label><textarea name="note" class="textarea" placeholder="分かった事実、未確認事項、次の対応を記載してください。"></textarea></div><button class="button" type="submit">判断を確認</button></form><div id="feedback" aria-live="polite"></div></div></div>';
}
const people=["練習社員A","練習社員B","練習社員C","練習社員D","練習社員E","練習社員F"];
function cybozu(){
return '<div class="sim"><div class="sim-head">サイボウズ予定登録 <span>模擬画面</span></div><div class="sim-body"><h3>新しい予定</h3><p class="muted small">社員名と予定名、予定メニュー、日時、参加者を入力します。予定の種類は通常予定、施設は未選択にします。</p><div class="slot busy">予約済み：第1会議室 / 2026-12-08 10:00〜11:00</div><div class="slot">空き候補：第1会議室 / 2026-12-08 13:00〜14:00</div><form id="cybozuForm"><div class="fields">'+
'<div class="field"><label>標題（名前＋予定名）</label><input class="input" name="title" placeholder="練習社員A 定例MTG" required></div>'+
'<div class="field"><label>予定メニュー</label><select class="input" name="menu" required><option value="">選択する</option><option>MTG</option><option>社内MTG</option><option>区分商談</option><option>一棟商談</option><option>テレカンブース</option><option>外出</option></select></div>'+
'<div class="grid-2"><div class="field"><label>開始日</label><input class="input" name="date" type="date" value="2026-12-08"></div><div class="field"><label>利用場所</label><select class="input" name="room"><option>第1会議室</option><option>テレカンブースA</option><option>利用なし</option></select></div></div>'+
'<div class="grid-2"><div class="field"><label>開始</label><input class="input" name="start" type="time" value="10:00"></div><div class="field"><label>終了</label><input class="input" name="end" type="time" value="11:00"></div></div>'+
'<div class="field"><label>予定の種類</label><input class="input" value="通常予定（変更なし）" disabled></div>'+
'<div class="field"><label><input type="checkbox" name="all"> 参加者を全員選択</label><div class="grid-2">'+people.map((name,i)=>'<label class="option"><input type="checkbox" name="person" value="'+i+'"> '+name+'</label>').join("")+'</div></div>'+
'<div class="field"><label>施設</label><input class="input" value="選択なし" disabled></div>'+
'<div class="field"><label>メモ（任意）</label><textarea class="textarea" name="memo" placeholder="オンラインミーティングURLなど"></textarea></div>'+
'<button class="button" type="submit">重複・登録内容を確認</button></div></form><div id="feedback" aria-live="polite"></div></div></div>';
}
const auth=[
["初回接続","表示された2語と接続要求を照合する","確認せず接続する"],
["ログイン承認","自分の操作と表示内容を照合して承認する","内容を見ずに承認する"],
["不審要求","要求を拒否して管理者に報告する","心当たりがなくても承認する"],
["通知が届かない","正式な代替手順で6桁コードを扱う","6桁コードを第三者へ送る"],
["端末の紛失","正式な復旧窓口に連絡する","他人の端末で代理認証する"]
];
function authSim(c){
const n=pg(c.id).authStep||0;if(n>=5)return '<div class="feedback good">5つの認証演習を完了しました。</div>';
const a=auth[n];return '<div class="sim"><div class="sim-head">Salesforce Authenticator <span>'+(n+1)+'/5</span></div><div class="sim-body"><h3>'+a[0]+'</h3><p class="muted small">適切な操作を選択してください。</p><button class="option" style="width:100%;text-align:left" data-act="auth" data-id="'+c.id+'" data-answer="ok">'+a[1]+'</button><button class="option" style="width:100%;text-align:left" data-act="auth" data-id="'+c.id+'" data-answer="bad">'+a[2]+'</button><div id="feedback" aria-live="polite"></div></div></div>';
}
function courseView(id){
const c=byId(id);if(!c){location.hash="#library";return}
db.recent=[id,...db.recent.filter(x=>x!==id)].slice(0,20);put(id,{started:true});
main.innerHTML=crumb(cat(c.cat).name+' / '+c.title)+'<div class="eyebrow">WORK-BASED LEARNING</div><h1>'+esc(c.title)+'</h1><div class="meta"><span class="status">'+status(id)+'</span><span class="pill">◷ 約'+c.duration+'分</span><span class="pill">演習＋4問</span></div><div class="lesson-layout"><div class="panel"><div class="card"><h2>学習目標</h2><p>'+esc(c.goal)+'</p><h2 style="margin-top:22px">ケース</h2><p>'+esc(c.scenario)+'</p><div class="facts"><div class="lead-title">確認する資料・条件</div><p>'+esc(c.evidence)+'</p></div><h2>判断の根拠</h2><p>'+esc(c.reason)+'</p><div class="callout"><strong>推奨する初動</strong><p>'+esc(c.correct)+'</p></div></div>'+
(id==="cybozu"?cybozu():id==="authenticator"?authSim(c):genericSim(c))+
'<div id="next"><a class="button secondary" href="#folder/'+c.cat+'">分野に戻る</a> '+(pg(id).practice?'<a class="button" href="#quiz/'+id+'">確認問題へ進む ›</a>':'<span class="muted small">演習後に確認問題へ進めます</span>')+'</div></div>'+aside(c)+'</div>';
}
function quizView(id){
const c=byId(id);if(!c){location.hash="#library";return}
if(!pg(id).practice){location.hash="#course/"+id;return}
const qs=quizFor(c),r=results[id];
main.innerHTML=crumb(c.title+' / 確認問題')+'<div class="eyebrow">KNOWLEDGE CHECK</div><h1>確認問題｜'+esc(c.title)+'</h1><p class="lead">4問すべて正解で修了です。判断の理由も確認してください。</p><div class="lesson-layout"><div class="card"><form id="quizForm" data-id="'+id+'">'+qs.map((q,i)=>'<div class="quiz-q"><div class="eyebrow">QUESTION '+(i+1)+'</div><h3>'+esc(q.question)+'</h3>'+q.choices.map((a,j)=>'<label class="option"><input type="radio" name="q'+i+'" value="'+j+'" '+(r&&r.answers[i]===j?"checked":"")+' '+(r?"disabled":"")+'><span>'+esc(a)+'</span></label>').join("")+'</div>').join("")+(r?"":'<button class="button" type="submit">採点する</button>')+'</form>'+
(r?'<section class="result"><div class="eyebrow">採点結果</div><div class="score">'+r.score+' / 4</div><p>'+(r.score===4?"全問正解・修了":"解説を読んで再挑戦してください")+'</p>'+qs.map((q,i)=>'<div class="review"><strong>問'+(i+1)+'　'+(r.answers[i]===q.answer?"正解":"不正解")+'</strong><p>'+esc(q.explanation)+'</p><p class="small muted">正解：'+esc(q.choices[q.answer])+'</p></div>').join("")+'<button class="button secondary" data-act="retry" data-id="'+id+'">もう一度解く</button> <a class="button" href="#progress">学習記録へ</a></section>':"")+'</div>'+aside(c)+'</div>';
}
function progressView(){
const completed=courses.filter(c=>done(c.id)).length,active=courses.filter(c=>status(c.id)==="受講中").length;
main.innerHTML=crumb("学習記録")+'<h1>学習記録</h1><p class="lead">この端末のブラウザ内だけに保存されています。正式な社員受講記録ではありません。</p><div class="hero"><div class="stat-row"><div class="stat"><div class="num">'+completed+'/'+courses.length+'</div><div class="label">修了</div></div><div class="stat"><div class="num">'+active+'</div><div class="label">受講中</div></div><div class="stat"><div class="num">'+Math.round(completed*100/courses.length)+'%</div><div class="label">修了率</div></div></div></div><div class="section"><h2>分野別</h2><div class="folder-grid">'+categories.map(c=>{const n=courses.filter(x=>x.cat===c.id&&done(x.id)).length,t=courses.filter(x=>x.cat===c.id).length;return '<a class="card" href="#folder/'+c.id+'"><h3>'+esc(c.name)+'</h3>'+n+' / '+t+'講座<div class="progressline"><i style="width:'+Math.round(100*n/t)+'%"></i></div></a>'}).join("")+'</div></div>';
}
function restView(){main.innerHTML=crumb("休憩コーナー")+'<h1>休憩コーナー</h1><p class="lead">動画視聴は必須研修や修了判定には含まれません。</p><div class="card"><h2>たくだん｜宅建・不動産トーク</h2><p>公開されているYouTube動画を視聴できます。</p><a class="button" href="https://www.youtube.com/@takudan2021" target="_blank" rel="noopener noreferrer">YouTubeで開く ↗</a>　<a class="button secondary" href="#library">学習へ戻る</a></div>'}
function aboutView(){main.innerHTML=crumb("このアプリについて")+'<h1>このアプリについて</h1><div class="card"><p>本アプリは旧Sitesアプリのソースを移植したものではなく、記録された要件から再構築したデモです。</p><p>教材内の事例・顧客・社員は架空です。宅建や金融関連の法令は年度と取扱業務を確認してから正式教材として利用してください。</p><p>履歴はブラウザ内のlocalStorageに保存され、サーバーへ送信されません。GitHub Pagesは公開サイトになる可能性があります。</p></div>'}
function render(){
const r=route();
if(r.startsWith("course/"))courseView(r.slice(7));
else if(r.startsWith("quiz/"))quizView(r.slice(5));
else if(query){const q=query.toLowerCase();listing(courses.filter(c=>(c.title+c.goal+c.evidence+c.scenario).toLowerCase().includes(q)),"検索結果："+query,false)}
else if(r==="home")home();
else if(r==="library"||r==="all")listing(courses,"すべての教材",true);
else if(r.startsWith("folder/")){const id=r.slice(7);listing(courses.filter(c=>c.cat===id),cat(id).name,false)}
else if(r==="starred")listing(courses.filter(c=>db.favorites.includes(c.id)),"スター付き",false);
else if(r==="progress")progressView();
else if(r==="break")restView();
else if(r==="about")aboutView();
else home();
}
function feedback(text,good){const el=$("#feedback");if(el)el.innerHTML='<div class="feedback '+(good?"good":"bad")+'">'+esc(text)+'</div>'}
function success(id){put(id,{practice:true});feedback("演習を完了しました。自由記述の内容は自動採点していません。確認問題へ進んでください。",true);const next=$("#next");if(next)next.innerHTML='<a class="button" href="#quiz/'+id+'">確認問題へ進む ›</a>'}
document.addEventListener("click",e=>{
const b=e.target.closest("[data-act]");
if(b){e.preventDefault();const id=b.dataset.id;
if(b.dataset.act==="star"){db.favorites=db.favorites.includes(id)?db.favorites.filter(x=>x!==id):db.favorites.concat(id);save();render()}
if(b.dataset.act==="filter"){db.filter=b.dataset.value;save();render()}
if(b.dataset.act==="layout"){db.layout=db.layout==="grid"?"list":"grid";save();render()}
if(b.dataset.act==="retry"){delete results[id];render()}
if(b.dataset.act==="auth"){if(b.dataset.answer==="bad")feedback("不適切な操作です。要求元・本人の行動を照合してください。",false);else{const n=(pg(id).authStep||0)+1;put(id,{authStep:n,practice:n===5});render()}}
}
if(e.target.closest("#menu-btn")){const opened=$("#drawer").classList.toggle("open");$("#shade").hidden=!opened;$("#menu-btn").setAttribute("aria-expanded",String(opened))}
if(e.target.closest("#shade")||e.target.closest("#drawer a")){$("#drawer").classList.remove("open");$("#shade").hidden=true;$("#menu-btn").setAttribute("aria-expanded","false")}
});
document.addEventListener("change",e=>{
if(e.target.name==="all")document.querySelectorAll('input[name="person"]').forEach(x=>x.checked=e.target.checked);
if(e.target.name==="person"){const x=$('input[name="all"]');if(x)x.checked=[...document.querySelectorAll('input[name="person"]')].every(y=>y.checked)}
});
document.addEventListener("submit",e=>{
if(e.target.id==="practice"){e.preventDefault();const c=byId(e.target.dataset.id),a=e.target.querySelector('input[name="decision"]:checked'),n=e.target.querySelector('textarea[name="note"]').value.trim();if(!a)feedback("対応を選択してください。");else if(a.value!=="0")feedback("選択した対応は適切ではありません。資料と判断根拠を見直してください。");else if(n.length<20)feedback("事実、未確認事項、次の対応を20文字以上で整理してください。");else success(c.id)}
if(e.target.id==="cybozuForm"){e.preventDefault();const f=e.target.elements,t=f.title.value.trim(),s=f.start.value,u=f.end.value;if(!t||!t.includes(" ")&&!t.includes("　"))feedback("標題は名前＋予定名にしてください。");else if(!f.menu.value)feedback("予定メニューを選んでください。");else if(!s||!u||s>=u)feedback("開始・終了時刻を確認してください。");else if(f.room.value==="第1会議室"&&f.date.value==="2026-12-08"&&s<"11:00"&&u>"10:00")feedback("第1会議室の予約済み時間と重複しています。");else if(e.target.querySelectorAll('input[name="person"]:checked').length!==6)feedback("参加者を全員選択してください。");else success("cybozu")}
if(e.target.id==="quizForm"){e.preventDefault();const id=e.target.dataset.id,qs=quizFor(byId(id)),answers=qs.map((_,i)=>{const q=e.target.querySelector('input[name="q'+i+'"]:checked');return q?Number(q.value):null});if(answers.includes(null)){alert("4問すべて回答してください。");return}const score=answers.filter((x,i)=>x===qs[i].answer).length;results[id]={answers,score};const prev=pg(id),passed=score===4,update={score,bestScore:Math.max(prev.bestScore||0,prev.score||0,score),done:prev.done===true||passed,attempts:(prev.attempts||0)+1};if(passed&&!prev.firstPassedAt)update.firstPassedAt=new Date().toISOString();put(id,update);render();window.scrollTo(0,0)}
});
$("#global-search").addEventListener("input",e=>{query=e.target.value.trim();if(!route().startsWith("course/")&&!route().startsWith("quiz/"))render()});
window.addEventListener("hashchange",()=>{if(route().startsWith("course/")||route().startsWith("quiz/")){query="";$("#global-search").value=""}render();scrollTo(0,0)});
nav();render();

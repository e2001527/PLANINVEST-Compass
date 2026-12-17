
import {categories,courses,quizFor,shuffledQuiz} from "./courses.js";
import {draftContent,drillSets,mockExams} from "./content-draft.js";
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
// Trial-course records are handled independently and stay out of the
// standard progress aggregation (home stats / progress view).
const counted=courses.filter(c=>c.type!=="trial");
const draftOf=id=>draftContent[id]||null;
const isDraft=c=>c.status==="unconfirmed"||(draftOf(c.id)?.status==="unconfirmed");
const draftBadge=c=>isDraft(c)?'<span class="pill draft-badge">確認前ドラフト</span>':"";
const quizCount=c=>c.quizOverride?c.quizOverride.length:(c.type==="reading"||c.type==="lesson")?(c.extraQuiz||[]).length:4;
let extraResults={};
let drillState={};
let examResults={};
let query="",results={};
const route=()=>decodeURIComponent(location.hash.slice(1)||"home");
const crumb=(s)=>'<p class="crumb"><a href="#home">ホーム</a>　›　'+esc(s)+'</p>';
const nav=()=>{$("#folder-menu").innerHTML=categories.map(c=>'<a href="#folder/'+c.id+'">▣　'+esc(c.name)+'</a>').join("")+'<a href="#drills">▤　一問一答ドリル</a>'+'<a href="#exam">✎　自作模試</a>'};
const drillFolderCard=()=>'<a class="folder" href="#drills"><div class="folder-icon">▤</div><div><div class="folder-name">一問一答ドリル</div><div class="folder-desc">宅建4分野の○×ドリル（結果は記録されません）</div><div class="folder-count">'+drillSets.length+'セット・'+drillSets.reduce((n,d)=>n+d.questions.length,0)+'問　›</div></div></a>';
const examFolderCard=()=>'<a class="folder" href="#exam"><div class="folder-icon">✎</div><div><div class="folder-name">自作模試 <span class="pill draft-badge">未確認ドラフト</span></div><div class="folder-desc">宅建・本番形式50問のオリジナル模試（正答確認前／結果は記録されません）</div><div class="folder-count">'+mockExams.length+'回分・'+mockExams.reduce((n,x)=>n+x.questions.length,0)+'問　›</div></div></a>';
const folder=c=>'<a class="folder" href="#folder/'+c.id+'"><div class="folder-icon">▣</div><div><div class="folder-name">'+esc(c.name)+'</div><div class="folder-desc">'+esc(c.description)+'</div><div class="folder-count">'+courses.filter(x=>x.cat===c.id).length+'講座　›</div></div></a>';
function courseCard(c){
const starred=db.favorites.includes(c.id), badge=status(c.id);
return '<article class="card course-card"><div class="bar"><span class="pill">'+esc(cat(c.cat).name)+'</span>'+draftBadge(c)+'<span class="status '+(done(c.id)?"done":badge==="受講中"?"work":"")+'">'+badge+'</span><button data-act="star" data-id="'+c.id+'" class="star '+(starred?"is-on":"")+'" aria-label="スター切替">'+(starred?"★":"☆")+'</button></div><a href="#course/'+c.id+'"><h3>'+esc(c.title)+'</h3></a><div class="detail">'+esc(c.goal)+'</div><div class="foot"><span>◷ 約'+c.duration+'分・'+quizCount(c)+'問</span><a class="link" href="#course/'+c.id+'">開く ›</a></div></article>';
}
function cards(list){return '<div class="'+(db.layout==="grid"?"course-grid":"listview")+'">'+(list.map(courseCard).join("")||'<div class="empty">該当する講座はありません。</div>')+'</div>'}
function home(){
const finished=counted.filter(c=>done(c.id)).length,active=counted.filter(c=>status(c.id)==="受講中").length;
main.innerHTML='<section class="hero"><div class="eyebrow">PLANINVEST COMPASS / 学習ライブラリ</div><h1>必要な知識と操作を、自分のペースで。</h1><p class="muted">社内システム、IT、AI、コンプライアンス、宅建業法をケースと模擬演習で学習します。</p><div class="stat-row"><div class="stat"><div class="num">'+courses.length+'</div><div class="label">講座</div></div><div class="stat"><div class="num">'+active+'</div><div class="label">受講中</div></div><div class="stat"><div class="num">'+finished+'</div><div class="label">修了</div></div></div></section>'+
'<div class="callout warning small"><b>再構築デモ：</b>旧Sites版の完全移植ではありません。教材は架空事例で、正式な社内運用・法令の年度確認前です。公開ページへ個人情報を入力しないでください。</div>'+
'<section class="section"><div class="section-head"><h2>分野別フォルダ</h2><a class="link" href="#library">すべての教材 ›</a></div><div class="folder-grid">'+categories.map(folder).join("")+drillFolderCard()+examFolderCard()+'</div></section>'+
'<section class="section"><div class="section-head"><h2>続きから学ぶ</h2><a href="#progress" class="link">学習記録 ›</a></div>'+cards((db.recent.length?db.recent.slice(0,4).map(byId).filter(Boolean):["cybozu","authenticator"].map(byId)))+'</section>';
}
function listing(list,title,withFolders){
let data=list.filter(c=>db.filter==="all"||(db.filter==="done"?done(c.id):db.filter==="doing"?status(c.id)==="受講中":status(c.id)==="未受講"));
main.innerHTML=crumb(title)+'<div class="eyebrow">COURSE LIBRARY</div><h1>'+esc(title)+'</h1><p class="lead">目的に合わせて分野や受講状態で教材を探せます。各講座は模擬演習と確認問題4問です。</p>'+
(withFolders?'<div class="folder-grid" style="margin-bottom:25px">'+categories.map(folder).join("")+drillFolderCard()+examFolderCard()+'</div>':"")+
'<div class="controls"><div class="left">'+[["all","すべて"],["todo","未受講"],["doing","受講中"],["done","修了"]].map(x=>'<button class="chip '+(db.filter===x[0]?"active":"")+'" data-act="filter" data-value="'+x[0]+'">'+x[1]+'</button>').join("")+'</div><button class="chip" data-act="layout">'+(db.layout==="grid"?"☷ リスト表示":"▦ グリッド表示")+'</button></div><div class="section-head"><h2>講座 <span class="muted small">'+data.length+'件</span></h2></div>'+cards(data);
}
function aside(c){const step3=c.type==="trial"?"ミニテスト（5問・満点で合格）":c.type==="reading"?"確認クイズ（"+quizCount(c)+"問）":c.type==="lesson"?"講座固有クイズ（"+quizCount(c)+"問・自己チェック）":"確認問題（4問）";const steps=c.isNew?'<div class="lesson-step">01　解説と用語</div><div class="lesson-step">02　手順と誤判断</div><div class="lesson-step">03　'+step3+'</div>':'<div class="lesson-step">01　ケースと判断資料</div><div class="lesson-step">02　模擬操作・演習</div><div class="lesson-step">03　'+step3+'</div>';return '<aside class="card aside-card"><div class="eyebrow">学習ステップ</div>'+steps+'<p>架空の研修用データを使用します。実務では会社の正式ルールに従ってください。</p><button class="button secondary" data-act="star" data-id="'+c.id+'">☆ スター切替</button></aside>'}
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
function storySections(b){
if(!b||!b.story)return "";
return '<h2 style="margin-top:22px">ストーリー「'+esc(b.story.title)+'」</h2>'+b.story.scenes.map(s=>'<div class="facts">'+(s.head?'<div class="lead-title">'+esc(s.head)+'</div>':"")+'<p>'+esc(s.text).replace(/\n/g,"<br>")+'</p></div>').join("");
}
function bodySections(b){
if(!b)return "";
return storySections(b)+'<h2 style="margin-top:22px">解説</h2><p>'+esc(b.explanation).replace(/\n/g,"<br>")+'</p>'+
'<h2 style="margin-top:22px">用語ミニ解説</h2>'+(b.terms||[]).map(t=>'<div class="facts"><div class="lead-title">'+esc(t.term)+'</div><p>'+esc(t.def)+'</p></div>').join("")+
'<h2 style="margin-top:22px">手順・プロセス</h2><ol>'+(b.steps||[]).map(x=>'<li>'+esc(x)+'</li>').join("")+'</ol>'+
'<h2 style="margin-top:22px">よくある誤判断・誤解</h2><ul>'+(b.pitfalls||[]).map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>'+
(b.keywords&&b.keywords.length?'<h2 style="margin-top:22px">検索キーワード</h2><p>'+b.keywords.map(k=>'<span class="pill">'+esc(k)+'</span>').join(" ")+'</p>':"");
}
function draftSections(c,d){
return '<div class="card"><div class="eyebrow">EXPANSION DRAFT</div><h2>拡充コンテンツ '+draftBadge(c)+'</h2>'+bodySections(d)+'</div>';
}
function extraQuizSection(c,d){
const qs=shuffledQuiz(c.id+":extra",d.extraQuiz),r=extraResults[c.id];
return '<div class="card" id="extra-quiz"><div class="eyebrow">COURSE-SPECIFIC QUIZ</div><h2>講座固有クイズ '+draftBadge(c)+'</h2><p class="small muted">この講座固有の追加問題です。修了・合格の判定には含まれません'+(c.type==="lesson"?"（自己チェック用です。修了は「学習を完了する」ボタンで記録します）":"（判定は従来どおり確認問題4問で行います）")+'。</p><form id="extraQuizForm" data-id="'+c.id+'">'+qs.map((q,i)=>'<div class="quiz-q"><div class="eyebrow">QUESTION '+(i+1)+'</div><h3>'+esc(q.question)+'</h3>'+q.choices.map((a,j)=>'<label class="option"><input type="radio" name="e'+i+'" value="'+j+'" '+(r&&r.answers[i]===j?"checked":"")+' '+(r?"disabled":"")+'><span>'+esc(a)+'</span></label>').join("")+'</div>').join("")+(r?"":'<button class="button secondary" type="submit">採点する</button>')+'</form>'+
(r?'<section class="result"><div class="eyebrow">採点結果</div><div class="score">'+r.score+' / '+qs.length+'</div>'+qs.map((q,i)=>'<div class="review"><strong>問'+(i+1)+'　'+(r.answers[i]===q.answer?"正解":"不正解")+'</strong>'+(q.explanation?'<p>'+esc(q.explanation)+'</p>':"")+'<p class="small muted">正解：'+esc(q.choices[q.answer])+'</p></div>').join("")+'<button class="button secondary" data-act="extra-retry" data-id="'+c.id+'">もう一度解く</button></section>':"")+'</div>';
}
function renderNewCourse(c){
const isLesson=c.type==="lesson";
const extraHtml=isLesson&&c.extraQuiz&&c.extraQuiz.length?extraQuizSection(c,c):"";
const nextHtml=isLesson
?'<div id="next"><a class="button secondary" href="#folder/'+c.cat+'">分野に戻る</a> <button class="button" data-act="complete" data-id="'+c.id+'">'+(done(c.id)?"✓ 学習完了済み（取り消す）":"学習を完了する")+'</button></div>'
:'<div id="next"><a class="button secondary" href="#folder/'+c.cat+'">分野に戻る</a> <a class="button" href="#quiz/'+c.id+'">'+(c.type==="trial"?"ミニテストへ進む（5問・満点で合格）":"確認クイズへ進む（"+quizCount(c)+"問）")+' ›</a></div>';
main.innerHTML=crumb(cat(c.cat).name+' / '+c.title)+'<div class="eyebrow">'+(c.type==="trial"?"TRIAL COURSE":c.type==="reading"?"READING COURSE":"TAKKEN EXAM COURSE")+'</div><h1>'+esc(c.title)+'</h1><div class="meta"><span class="status">'+status(c.id)+'</span><span class="pill">◷ 約'+c.duration+'分</span>'+draftBadge(c)+'</div>'+
(c.note?'<div class="callout warning small"><b>確認前ドラフト：</b>'+esc(c.note)+' 正式教材ではありません。内容は確認中です。</div>':"")+
'<div class="lesson-layout"><div class="panel"><div class="card"><h2>学習目標</h2><p>'+esc(c.goal)+'</p>'+
(c.scenario?'<h2 style="margin-top:22px">ケース</h2><p>'+esc(c.scenario)+'</p>':"")+bodySections(c.body)+'</div>'+
nextHtml+extraHtml+'</div>'+aside(c)+'</div>';
}
function courseView(id){
const c=byId(id);if(!c){location.hash="#library";return}
db.recent=[id,...db.recent.filter(x=>x!==id)].slice(0,20);put(id,{started:true});
if(c.isNew){renderNewCourse(c);return}
const d=draftOf(id),draftHtml=d?draftSections(c,d):"",extraHtml=d&&d.extraQuiz&&d.extraQuiz.length?extraQuizSection(c,d):"";
main.innerHTML=crumb(cat(c.cat).name+' / '+c.title)+'<div class="eyebrow">WORK-BASED LEARNING</div><h1>'+esc(c.title)+'</h1><div class="meta"><span class="status">'+status(id)+'</span><span class="pill">◷ 約'+c.duration+'分</span><span class="pill">演習＋4問</span>'+draftBadge(c)+'</div>'+(d?'<div class="callout warning small">確認前ドラフト：この講座には確認前の拡充コンテンツ（解説・用語・手順・誤判断・講座固有クイズ）が含まれます。正式教材ではありません。</div>':"")+'<div class="lesson-layout"><div class="panel"><div class="card"><h2>学習目標</h2><p>'+esc(c.goal)+'</p><h2 style="margin-top:22px">ケース</h2><p>'+esc(c.scenario)+'</p><div class="facts"><div class="lead-title">確認する資料・条件</div><p>'+esc(c.evidence)+'</p></div><h2>判断の根拠</h2><p>'+esc(c.reason)+'</p><div class="callout"><strong>推奨する初動</strong><p>'+esc(c.correct)+'</p></div></div>'+draftHtml+
(id==="cybozu"?cybozu():id==="authenticator"?authSim(c):genericSim(c))+
'<div id="next"><a class="button secondary" href="#folder/'+c.cat+'">分野に戻る</a> '+(pg(id).practice?'<a class="button" href="#quiz/'+id+'">確認問題へ進む ›</a>':'<span class="muted small">演習後に確認問題へ進めます</span>')+'</div>'+extraHtml+'</div>'+aside(c)+'</div>';
}
function quizView(id){
const c=byId(id);if(!c){location.hash="#library";return}
if(!c.isNew&&!pg(id).practice){location.hash="#course/"+id;return}
const qs=quizFor(c),r=results[id],total=qs.length,passScore=c.passScore??total;
main.innerHTML=crumb(c.title+' / 確認問題')+'<div class="eyebrow">KNOWLEDGE CHECK</div><h1>'+(c.type==="trial"?"ミニテスト":"確認問題")+'｜'+esc(c.title)+'</h1><p class="lead">'+(c.type==="trial"?"ミニテストです。5問すべて正解（満点）で合格です。":total+"問すべて正解で修了です。")+'判断の理由も確認してください。</p><div class="lesson-layout"><div class="card"><form id="quizForm" data-id="'+id+'">'+qs.map((q,i)=>'<div class="quiz-q"><div class="eyebrow">QUESTION '+(i+1)+'</div><h3>'+esc(q.question)+'</h3>'+q.choices.map((a,j)=>'<label class="option"><input type="radio" name="q'+i+'" value="'+j+'" '+(r&&r.answers[i]===j?"checked":"")+' '+(r?"disabled":"")+'><span>'+esc(a)+'</span></label>').join("")+'</div>').join("")+(r?"":'<button class="button" type="submit">採点する</button>')+'</form>'+
(r?'<section class="result"><div class="eyebrow">採点結果</div><div class="score">'+r.score+' / '+total+'</div><p>'+(r.score>=passScore?(c.type==="trial"?"全問正解・合格です":"全問正解・修了"):"解説を読んで再挑戦してください")+'</p>'+qs.map((q,i)=>'<div class="review"><strong>問'+(i+1)+'　'+(r.answers[i]===q.answer?"正解":"不正解")+'</strong><p>'+esc(q.explanation)+'</p><p class="small muted">正解：'+esc(q.choices[q.answer])+'</p></div>').join("")+'<button class="button secondary" data-act="retry" data-id="'+id+'">もう一度解く</button> <a class="button" href="#progress">学習記録へ</a></section>':"")+'</div>'+aside(c)+'</div>';
}
function progressView(){
const completed=counted.filter(c=>done(c.id)).length,active=counted.filter(c=>status(c.id)==="受講中").length;
main.innerHTML=crumb("学習記録")+'<h1>学習記録</h1><p class="lead">この端末のブラウザ内だけに保存されています。正式な社員受講記録ではありません。</p><div class="hero"><div class="stat-row"><div class="stat"><div class="num">'+completed+'/'+counted.length+'</div><div class="label">修了</div></div><div class="stat"><div class="num">'+active+'</div><div class="label">受講中</div></div><div class="stat"><div class="num">'+Math.round(completed*100/counted.length)+'%</div><div class="label">修了率</div></div></div></div><div class="section"><h2>分野別</h2><div class="folder-grid">'+categories.map(c=>{const n=counted.filter(x=>x.cat===c.id&&done(x.id)).length,t=counted.filter(x=>x.cat===c.id).length;return '<a class="card" href="#folder/'+c.id+'"><h3>'+esc(c.name)+'</h3>'+n+' / '+t+'講座<div class="progressline"><i style="width:'+Math.round(100*n/t)+'%"></i></div></a>'}).join("")+'</div></div>';
}
function restView(){main.innerHTML=crumb("休憩コーナー")+'<h1>休憩コーナー</h1><p class="lead">動画視聴は必須研修や修了判定には含まれません。</p><div class="card"><h2>たくだん｜宅建・不動産トーク</h2><p>公開されているYouTube動画を視聴できます。</p><a class="button" href="https://www.youtube.com/@takudan2021" target="_blank" rel="noopener noreferrer">YouTubeで開く ↗</a>　<a class="button secondary" href="#library">学習へ戻る</a></div>'}
function aboutView(){main.innerHTML=crumb("このアプリについて")+'<h1>このアプリについて</h1><div class="card"><p>本アプリは旧Sitesアプリのソースを移植したものではなく、記録された要件から再構築したデモです。</p><p>教材内の事例・顧客・社員は架空です。宅建や金融関連の法令は年度と取扱業務を確認してから正式教材として利用してください。</p><p>履歴はブラウザ内のlocalStorageに保存され、サーバーへ送信されません。GitHub Pagesは公開サイトになる可能性があります。</p></div>'}
function drillsView(){
main.innerHTML=crumb("一問一答ドリル")+'<div class="eyebrow">ONE-QUESTION DRILLS</div><h1>一問一答ドリル</h1><p class="lead">宅建4分野の○×ドリルです。1問ごとにその場で正誤と解説を確認できます。ドリルの結果は学習記録・修了判定には含まれません。</p><div class="callout warning small"><b>確認前ドラフト：</b>全問オリジナル作問（過去問そのものは収録していません）。正式教材ではありません。</div><div class="folder-grid">'+drillSets.map(d=>{const st=drillState[d.id]||{},answered=Object.keys(st).length,correct=d.questions.filter((q,i)=>st[i]===q.answer).length;return '<a class="folder" href="#drill/'+d.id+'"><div class="folder-icon">▤</div><div><div class="folder-name">'+esc(d.field)+'</div><div class="folder-desc">○×形式・'+d.questions.length+'問・解説つき</div><div class="folder-count">'+(answered?"回答済み "+answered+"問・正解 "+correct+"問":"未実施")+'　›</div></div></a>'}).join("")+'</div>';
}
function drillView(id){
const d=drillSets.find(x=>x.id===id);if(!d){location.hash="#drills";return}
const st=drillState[id]||{},answered=Object.keys(st).length,correct=d.questions.filter((q,i)=>st[i]===q.answer).length;
main.innerHTML=crumb('一問一答ドリル / '+d.field)+'<div class="eyebrow">ONE-QUESTION DRILL</div><h1>'+esc(d.field)+'｜一問一答</h1><p class="lead">正しいものには ○、誤っているものには × を選んでください。回答するとすぐに正誤と解説が表示されます。結果は記録されません。</p><div class="hero"><div class="stat-row"><div class="stat"><div class="num">'+answered+' / '+d.questions.length+'</div><div class="label">回答済み</div></div><div class="stat"><div class="num">'+correct+'</div><div class="label">正解</div></div></div></div>'+
d.questions.map((q,i)=>{const chosen=st[i],answeredQ=chosen!==undefined,ok=answeredQ&&chosen===q.answer;return '<div class="card quiz-q"><div class="eyebrow">QUESTION '+(i+1)+'</div><h3>'+esc(q.statement)+'</h3><div>'+[true,false].map(v=>'<button class="option" style="width:46%;margin-right:2%;text-align:center" data-act="drill-answer" data-id="'+id+'" data-q="'+i+'" data-v="'+v+'" '+(answeredQ?"disabled":"")+'>'+(v?"○":"×")+'</button>').join("")+'</div>'+(answeredQ?'<div class="review"><strong>'+(ok?"正解":"不正解")+'（正解：'+(q.answer?"○":"×")+'）</strong><p>'+esc(q.explanation)+'</p></div>':"")+'</div>'}).join("")+
'<p><button class="button secondary" data-act="drill-reset" data-id="'+id+'">このセットをリセット</button> <a class="button secondary" href="#drills">ドリル一覧へ</a></p>';
}
const EXAM_FIELDS=["宅建業法","権利関係","法令上の制限","税・その他"];
const examDraftNote='<div class="callout warning small"><b>未確認ドラフト（正答確認前）：</b>この模試は正答確認前のドラフトです。問題・正答・解説は正式教材として確認されていません。結果は学習記録・修了判定には含まれません。</div>';
function examListView(){
main.innerHTML=crumb("自作模試")+'<div class="eyebrow">MOCK EXAMS</div><h1>自作模試 <span class="pill draft-badge">未確認ドラフト</span></h1><p class="lead">宅建試験の本番形式（50問・四肢択一／配分：宅建業法20・権利関係14・法令上の制限8・税・その他8）に合わせたオリジナル模試です。提出するとスコアと分野別の正答数、正答・解説の一覧を確認できます。</p>'+examDraftNote+'<div class="folder-grid">'+mockExams.map(x=>{const r=examResults[x.id];return '<a class="folder" href="#exam/'+x.id+'"><div class="folder-icon">✎</div><div><div class="folder-name">'+esc(x.title)+' <span class="pill draft-badge">未確認ドラフト</span></div><div class="folder-desc">'+esc(x.note)+'</div><div class="folder-count">'+x.questions.length+'問・四肢択一　'+(r?"実施済み："+r.score+" / "+x.questions.length+"点":"未実施")+'　›</div></div></a>'}).join("")+'</div>';
}
function examView(id){
const x=mockExams.find(v=>v.id===id);if(!x){location.hash="#exam";return}
const r=examResults[id],qs=x.questions;
const fieldSummary=r?'<div class="section"><h2>分野別の正答数</h2><div class="folder-grid">'+EXAM_FIELDS.map(f=>{const idxs=qs.map((q,i)=>q.field===f?i:-1).filter(i=>i>=0),ok=idxs.filter(i=>r.answers[i]===qs[i].answer).length;return '<div class="card"><h3>'+esc(f)+'</h3>'+ok+' / '+idxs.length+'問</div>'}).join("")+'</div></div>':"";
main.innerHTML=crumb('自作模試 / '+x.title)+'<div class="eyebrow">MOCK EXAM</div><h1>'+esc(x.title)+' <span class="pill draft-badge">未確認ドラフト</span></h1><p class="lead">全'+qs.length+'問・四肢択一です。各問で最も適切なものを1つ選んでください。結果はこの画面内だけに表示され、学習記録・修了判定には含まれません。</p>'+examDraftNote+
(r?'<section class="result"><div class="eyebrow">採点結果</div><div class="score">'+r.score+' / '+qs.length+'</div><p>未確認ドラフト（正答確認前）のため、このスコアは目安です。</p></section>'+fieldSummary:"")+
'<div class="card"><form id="examForm" data-id="'+id+'">'+qs.map((q,i)=>'<div class="quiz-q"><div class="eyebrow">QUESTION '+(i+1)+'｜'+esc(q.field)+'｜'+esc(q.topic)+'｜'+esc(q.level)+'</div><h3>'+esc(q.question)+'</h3>'+q.choices.map((a,j)=>'<label class="option"><input type="radio" name="x'+i+'" value="'+j+'" '+(r&&r.answers[i]===j?"checked":"")+' '+(r?"disabled":"")+'><span>'+esc(a)+'</span></label>').join("")+(r?'<div class="review"><strong>'+(r.answers[i]===q.answer?"正解":"不正解")+'</strong><p>'+esc(q.explanation)+'</p><p class="small muted">正解：'+(q.answer+1)+'．'+esc(q.choices[q.answer])+'</p></div>':"")+'</div>').join("")+
(r?'<button class="button secondary" type="button" data-act="exam-retry" data-id="'+id+'">もう一度解く</button> <a class="button" href="#exam">模試一覧へ</a>':'<p class="small muted">未確認ドラフト（正答確認前）です。全問に回答すると採点できます。</p><button class="button" type="submit">提出して採点する</button>')+'</form></div>';
}
function render(){
const r=route();
if(r.startsWith("course/"))courseView(r.slice(7));
else if(r.startsWith("quiz/"))quizView(r.slice(5));
else if(r==="drills")drillsView();
else if(r.startsWith("drill/"))drillView(r.slice(6));
else if(r==="exam")examListView();
else if(r.startsWith("exam/"))examView(r.slice(5));
else if(query){const q=query.toLowerCase();listing(courses.filter(c=>(c.title+c.goal+(c.evidence||"")+(c.scenario||"")+(draftOf(c.id)?.explanation||"")+(c.body?c.body.explanation+" "+(c.body.keywords||[]).join(" "):"")).toLowerCase().includes(q)),"検索結果："+query,false)}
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
if(b.dataset.act==="complete"){put(id,done(id)?{done:false}:{done:true,practice:true,started:true});render()}
if(b.dataset.act==="drill-answer"){const st=drillState[id]=drillState[id]||{};if(st[b.dataset.q]===undefined)st[b.dataset.q]=b.dataset.v==="true";render()}
if(b.dataset.act==="drill-reset"){delete drillState[id];render()}
if(b.dataset.act==="exam-retry"){delete examResults[id];render();window.scrollTo(0,0)}
if(b.dataset.act==="extra-retry"){delete extraResults[id];render();const el=document.getElementById("extra-quiz");if(el)el.scrollIntoView()}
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
if(e.target.id==="extraQuizForm"){e.preventDefault();const id=e.target.dataset.id,d=draftOf(id)||byId(id),qs=shuffledQuiz(id+":extra",d.extraQuiz),answers=qs.map((_,i)=>{const q=e.target.querySelector('input[name="e'+i+'"]:checked');return q?Number(q.value):null});if(answers.includes(null)){alert("すべての問題に回答してください。");return}extraResults[id]={answers,score:answers.filter((x,i)=>x===qs[i].answer).length};render();const el=document.getElementById("extra-quiz");if(el)el.scrollIntoView()}
if(e.target.id==="quizForm"){e.preventDefault();const id=e.target.dataset.id,qs=quizFor(byId(id)),answers=qs.map((_,i)=>{const q=e.target.querySelector('input[name="q'+i+'"]:checked');return q?Number(q.value):null});if(answers.includes(null)){alert(qs.length+"問すべて回答してください。");return}const score=answers.filter((x,i)=>x===qs[i].answer).length;results[id]={answers,score};const prev=pg(id),passed=score>=(byId(id).passScore??qs.length),update={score,bestScore:Math.max(prev.bestScore||0,prev.score||0,score),done:prev.done===true||passed,attempts:(prev.attempts||0)+1};if(passed&&!prev.firstPassedAt)update.firstPassedAt=new Date().toISOString();put(id,update);render();window.scrollTo(0,0)}
if(e.target.id==="examForm"){e.preventDefault();const id=e.target.dataset.id,x=mockExams.find(v=>v.id===id),qs=x.questions,answers=qs.map((_,i)=>{const q=e.target.querySelector('input[name="x'+i+'"]:checked');return q?Number(q.value):null});if(answers.includes(null)){alert(qs.length+"問すべて回答してください。");return}examResults[id]={answers,score:answers.filter((a,i)=>a===qs[i].answer).length};render();window.scrollTo(0,0)}
});
$("#global-search").addEventListener("input",e=>{query=e.target.value.trim();if(!route().startsWith("course/")&&!route().startsWith("quiz/")&&!route().startsWith("exam/"))render()});
window.addEventListener("hashchange",()=>{if(route().startsWith("course/")||route().startsWith("quiz/")||route().startsWith("exam/")){query="";$("#global-search").value=""}render();scrollTo(0,0)});
nav();render();

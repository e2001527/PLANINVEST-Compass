/* Convert Compass expansion-draft markdown into a test-build data module.
   DRAFT TOOLING ONLY (2026-12-17): reads the markdown drafts kept outside the
   repo and writes assets/content-draft.js. It never edits assets/courses.js,
   so the facts / correct answers of the existing 45 courses are untouched.
   Re-run after a draft is revised; the output header records the sources. */
import {readFileSync, writeFileSync} from "node:fs";
import {courses} from "../assets/courses.js";

const HOME = process.env.HOME;
const SRC = {
  pilot: `${HOME}/workspace/proactivity/compass-content-pilot-2026-12-17.md`,
  batchA: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/batch-A-systems-it.md`,
  batchB: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/batch-B-ai-general.md`,
  batchC: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/batch-C-finance-takken1.md`,
  batchD: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/batch-D-takken2.md`,
  batchE: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/batch-E-salesforce-themodel.md`,
  batchG: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/batch-G-kenri.md`,
  batchH: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/batch-H-seigen.md`,
  batchI: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/batch-I-zei.md`,
  batchJ: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/batch-J-drills.md`,
  trial: `${HOME}/workspace/goals/compass/hidden_files/TRIAL-COURSE-COMPLIANCE-DRAFT.md`,
  mockExam: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/mock-exam-01.json`,
  mockExam2: `${HOME}/workspace/goals/compass/hidden_files/content-expansion/mock-exam-02.json`,
};

const norm = (s) => s.replace(/\s+/g, "").replace(/：/g, ":").trim();
const byTitle = new Map(courses.map((c) => [norm(c.title), c.id]));

function splitSections(md) {
  const parts = md.split(/^## /m).slice(1);
  return parts.map((p) => {
    const nl = p.indexOf("\n");
    return {heading: p.slice(0, nl).trim(), body: p.slice(nl + 1)};
  });
}
function subsections(body) {
  const subs = {};
  const parts = body.split(/^### /m);
  subs._lead = parts[0];
  for (const p of parts.slice(1)) {
    const nl = p.indexOf("\n");
    subs[p.slice(0, nl).trim()] = p.slice(nl + 1);
  }
  return subs;
}
const findSub = (subs, re) => {
  const key = Object.keys(subs).find((k) => re.test(k));
  return key ? subs[key] : "";
};
const bullets = (text) =>
  text.split("\n").filter((l) => /^-\s/.test(l)).map((l) => l.replace(/^-\s+/, "").trim());
const numbered = (text) =>
  text.split("\n").filter((l) => /^\d+\.\s/.test(l)).map((l) => l.replace(/^\d+\.\s+/, "").trim());
const paragraphs = (text) =>
  text.split(/\n\s*\n/)
    .map((s) => s.split("\n").map((l) => l.trim()).filter(Boolean)
      .reduce((acc, l, i) => acc + (i && /^\d+[.．]/.test(l) ? "\n" : "") + l, ""))
    .filter(Boolean);

/* Story-first sections (Takken drafts): "### ストーリー導入「title」" whose body
   is a sequence of scenes, each opened by a bold-only line "**第N場面：...**". */
function parseStory(subs) {
  const key = Object.keys(subs).find((k) => /ストーリー/.test(k));
  if (!key) return null;
  const tm = key.match(/「(.+?)」/);
  const scenes = [];
  let cur = null;
  for (const raw of subs[key].split("\n")) {
    const line = raw.trim();
    const sm = line.match(/^\*\*(.+?)\*\*$/);
    if (sm) { cur = {head: sm[1].trim(), text: ""}; scenes.push(cur); continue; }
    if (!line) continue;
    if (!cur) { cur = {head: "", text: ""}; scenes.push(cur); }
    cur.text += (cur.text ? "\n" : "") + line;
  }
  const kept = scenes.filter((s) => s.head || s.text);
  return kept.length ? {title: tm ? tm[1].trim() : "", scenes: kept} : null;
}

function parseQuiz(text) {
  const quiz = [];
  const lines = text.split("\n");
  let cur = null;
  for (const raw of lines) {
    const line = raw.trim();
    const qm = line.match(/^- Q\.\s*(.+)$/) || line.match(/^\*\*Q\d+\.\s*(.+?)\*\*$/);
    if (qm) { cur = {question: qm[1].trim(), choices: [], answer: -1}; quiz.push(cur); continue; }
    const cm = line.match(/^- [A-D]\.\s*(.+)$/);
    if (cm && cur) {
      let t = cm[1].trim();
      if (/（正解）$/.test(t)) { cur.answer = cur.choices.length; t = t.replace(/（正解）$/, "").trim(); }
      cur.choices.push(t); continue;
    }
    const em = line.match(/^解説[:：]\s*(.+)$/);
    if (em && cur) cur.explanation = em[1].trim();
  }
  return quiz.filter((q) => q.choices.length === 4 && q.answer >= 0);
}
function parseTerms(text) {
  return bullets(text).map((l) => {
    const i = l.indexOf("：");
    return i > 0 ? {term: l.slice(0, i).trim(), def: l.slice(i + 1).trim()} : {term: l, def: ""};
  });
}
function parseExpansion(body) {
  const subs = subsections(body);
  const goalM = (subs._lead || "").match(/学習目標[:：]\s*(.+)/);
  const goalFallback = paragraphs(findSub(subs, /^学習目標/)).join("");
  const kwText = findSub(subs, /キーワード/);
  const kwLine = kwText.split("\n").map((s) => s.trim()).filter(Boolean)[0] || "";
  const ex = {
    goal: goalM ? goalM[1].trim() : goalFallback,
    explanation: paragraphs(findSub(subs, /解説/)).join("\n\n"),
    terms: parseTerms(findSub(subs, /用語/)),
    steps: numbered(findSub(subs, /手順|プロセス/)),
    pitfalls: bullets(findSub(subs, /誤判断|誤解/)),
    extraQuiz: parseQuiz(findSub(subs, /クイズ|ミニテスト/)),
    keywords: kwLine.split(/[\/／]/).map((s) => s.trim()).filter(Boolean),
  };
  const story = parseStory(subs);
  if (story) ex.story = story;
  return ex;
}

const draftContent = {};
const unmatched = [];
function addExpansion(heading, body, source) {
  let title = heading
    .replace(/^[A-E]-?\d+[:：]\s*/, "")
    .replace(/^講座E\d+[:：]\s*/, "")
    .replace(/^パイロット\d+[:：]\s*/, "")
    .replace(/（[^）]*）$/, "")
    .trim();
  const id = byTitle.get(norm(title));
  if (!id) { unmatched.push(`${source}: ${heading}`); return; }
  if (draftContent[id]) { unmatched.push(`DUPLICATE ${source}: ${heading}`); return; }
  draftContent[id] = {status: "unconfirmed", source, ...parseExpansion(body)};
}

for (const key of ["batchA", "batchB", "batchC", "batchD"]) {
  for (const sec of splitSections(readFileSync(SRC[key], "utf8"))) {
    if (/完了(メモ|サマリー)/.test(sec.heading)) continue;
    addExpansion(sec.heading, sec.body, key);
  }
}
/* Pilot: sections start with "## パイロットN：<title>（分野）" */
for (const sec of splitSections(readFileSync(SRC.pilot, "utf8"))) {
  if (!/^パイロット/.test(sec.heading)) continue;
  addExpansion(sec.heading, sec.body, "pilot");
}

/* ---- New courses (test build only) ---- */
const newCourses = [];
for (const sec of splitSections(readFileSync(SRC.batchE, "utf8"))) {
  const m = sec.heading.match(/^講座(E\d+)[:：]\s*(.+)$/);
  if (!m) continue;
  const ex = parseExpansion(sec.body);
  newCourses.push({
    id: `sf_${m[1].toLowerCase()}`, cat: "extra", type: "reading",
    title: m[2].trim(), goal: ex.goal, duration: 10, required: false,
    status: "unconfirmed", source: "batchE",
    body: {explanation: ex.explanation, terms: ex.terms, steps: ex.steps, pitfalls: ex.pitfalls, keywords: ex.keywords},
    extraQuiz: ex.extraQuiz,
    note: "考え方・全体像の理解用。自社の利用可否は現契約による。",
  });
}
/* Trial course: only section "2. 試行講座 下書き" of the trial draft file. */
{
  const sec = splitSections(readFileSync(SRC.trial, "utf8")).find((s) => /^2\./.test(s.heading));
  const ex = parseExpansion(sec.body);
  const caseText = paragraphs(findSub(subsections(sec.body), /ケース/)).join("");
  newCourses.unshift({
    id: "trial_compliance_intro", cat: "extra", type: "trial",
    title: "企業コンプライアンス入門：迷ったときの判断と相談・通報の使い方",
    goal: ex.goal, duration: 12, required: false, trial: true, passScore: 5,
    status: "unconfirmed", source: "trial",
    scenario: caseText,
    body: {explanation: ex.explanation, terms: ex.terms, steps: ex.steps, pitfalls: ex.pitfalls, keywords: ex.keywords},
    quizOverride: ex.extraQuiz,
    note: "2027年2月少人数試行用。合格条件はミニテスト満点。正式な社内規程とは未照合。",
  });
}

/* ---- Takken exam courses (batch G/H/I): full draft courses in the three
   exam fields that had no courses yet (zero-to-pass curriculum, 2026-12-17).
   Same section shape as the expansions, except the steps subsection is
   headed "判断の流れ" / "手順・判断の流れ" instead of "手順". The story
   subsection is parsed by the shared parseStory(). Facts/answers come only
   from the drafts; nothing is invented here. */
function parseLesson(body) {
  const subs = subsections(body);
  const goalM = (subs._lead || "").match(/学習目標[:：]\s*(.+)/);
  const kwText = findSub(subs, /キーワード/);
  const kwLine = kwText.split("\n").map((s) => s.trim()).filter(Boolean)[0] || "";
  const ex = {
    goal: goalM ? goalM[1].trim() : "",
    explanation: paragraphs(findSub(subs, /解説/)).join("\n\n"),
    terms: parseTerms(findSub(subs, /用語/)),
    steps: numbered(findSub(subs, /手順|判断の流れ|プロセス/)),
    pitfalls: bullets(findSub(subs, /誤判断|誤解/)),
    extraQuiz: parseQuiz(findSub(subs, /クイズ/)),
    keywords: kwLine.split(/[\/／]/).map((s) => s.trim()).filter(Boolean),
  };
  const story = parseStory(subs);
  if (story) ex.story = story;
  return ex;
}
const LESSON_BATCHES = [
  {key: "batchG", cat: "kenri", idPrefix: "kenri", headRe: /^G(\d+)[:：]\s*(.+)$/, note: "宅建試験「権利関係」の新規講座ドラフト（ゼロから合格カリキュラム）。正式教材ではありません。"},
  {key: "batchH", cat: "seigen", idPrefix: "seigen", headRe: /^H(\d+)[:：]\s*(.+)$/, note: "宅建試験「法令上の制限」の新規講座ドラフト（ゼロから合格カリキュラム）。正式教材ではありません。"},
  {key: "batchI", cat: "zei", idPrefix: "zei", headRe: /^I-(\d+)[:：]\s*(.+)$/, note: "宅建試験「税・その他」の新規講座ドラフト（ゼロから合格カリキュラム）。正式教材ではありません。"},
];
for (const b of LESSON_BATCHES) {
  for (const sec of splitSections(readFileSync(SRC[b.key], "utf8"))) {
    const m = sec.heading.match(b.headRe);
    if (!m) continue;
    const ex = parseLesson(sec.body);
    const title = m[2].replace(/（[^）]*）$/, "").trim();
    newCourses.push({
      id: `${b.idPrefix}_${m[1].padStart(2, "0")}`, cat: b.cat, type: "lesson",
      title, goal: ex.goal, duration: 12, required: false,
      status: "unconfirmed", source: b.key,
      body: {story: ex.story || null, explanation: ex.explanation, terms: ex.terms, steps: ex.steps, pitfalls: ex.pitfalls, keywords: ex.keywords},
      extraQuiz: ex.extraQuiz,
      note: b.note,
    });
  }
}

/* ---- One-question-one-answer drills (batch J): 4 fields x 25 true/false
   questions with explanations. Drills are NOT courses: they live in their
   own export, are answered interactively, and their results are never
   recorded in progress or counted toward completion. */
const drillSets = [];
{
  const FIELD_IDS = ["takken", "kenri", "seigen", "zei"];
  const secs = splitSections(readFileSync(SRC.batchJ, "utf8"))
    .filter((s) => /^第\d+分野/.test(s.heading));
  secs.forEach((sec, si) => {
    const field = sec.heading.replace(/^第\d+分野｜/, "").replace(/（.*$/, "").trim();
    const questions = [];
    let cur = null;
    for (const raw of sec.body.split("\n")) {
      const line = raw.trim();
      const qm = line.match(/^\d+\.\s+(.+?)\s*\*\*([○×])\*\*$/);
      if (qm) { cur = {statement: qm[1].trim(), answer: qm[2] === "○", explanation: ""}; questions.push(cur); continue; }
      const em = line.match(/^解説[:：]\s*(.+)$/);
      if (em && cur) cur.explanation = em[1].trim();
    }
    drillSets.push({id: `drill_${FIELD_IDS[si] || si + 1}`, field, questions});
  });
}

/* ---- Mock exams (自作模試): original practice exams, NOT courses and NOT
   past exam questions. Results are never recorded in progress or counted
   toward completion (same treatment as the drills). The source JSON keeps
   1-based answers; the app convention is 0-based, converted here. */
const mockExams = [];
for (const [srcKey, examId] of [["mockExam", "mock_exam_01"], ["mockExam2", "mock_exam_02"]]) {
  const raw = JSON.parse(readFileSync(SRC[srcKey], "utf8"));
  mockExams.push({
    id: examId,
    title: raw.title,
    status: "unconfirmed",
    lawAsOf: raw.law_as_of,
    note: "全問オリジナル作問（過去問そのものは収録していません）。法令基準日は " + raw.law_as_of + " 施行法令を想定。",
    questions: raw.questions.map((q) => ({
      field: q.field, topic: q.topic, level: q.level,
      question: q.stem, choices: q.choices, answer: q.answer - 1,
      explanation: q.explanation,
    })),
  });
}

const out = `/* AUTO-GENERATED by scripts/convert-drafts.mjs -- do not hand-edit.
   TEST BUILD ONLY: every entry here is an UNCONFIRMED draft (status:"unconfirmed").
   Sources: content-expansion batch-A..E, batch-G (権利関係), batch-H (法令上の制限),
   batch-I (税・その他), batch-J (一問一答ドリル), mock-exam-01.json / mock-exam-02.json (自作模試),
   compass-content-pilot-2026-12-17.md, TRIAL-COURSE-COMPLIANCE-DRAFT.md.
   Existing course facts/answers live in courses.js and are not modified by this file. */
export const draftContent = ${JSON.stringify(draftContent, null, 1)};
export const newCourses = ${JSON.stringify(newCourses, null, 1)};
export const drillSets = ${JSON.stringify(drillSets, null, 1)};
export const mockExams = ${JSON.stringify(mockExams, null, 1)};
`;
writeFileSync(new URL("../assets/content-draft.js", import.meta.url), out);
console.log("expansions:", Object.keys(draftContent).length);
console.log("extraQuiz total:", Object.values(draftContent).reduce((n, d) => n + d.extraQuiz.length, 0));
console.log("newCourses:", newCourses.map((c) => `${c.id}(${c.type}, quiz ${(c.extraQuiz || c.quizOverride || []).length})`).join(", "));
console.log("drillSets:", drillSets.map((d) => `${d.id}(${d.field}, ${d.questions.length}Q)`).join(", "));
console.log("mockExams:", mockExams.map((x) => `${x.id}(${x.title}, ${x.questions.length}Q)`).join(", "));
if (unmatched.length) console.log("UNMATCHED:\n" + unmatched.join("\n"));

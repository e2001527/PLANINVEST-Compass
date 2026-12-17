import {readFileSync} from "node:fs";
import {courses,categories,quizFor} from "../assets/courses.js";
import {draftContent,drillSets,mockExams} from "../assets/content-draft.js";
import assert from "node:assert/strict";
const ids=courses.map(c=>c.id), catIds=categories.map(c=>c.id);
const base=courses.filter(c=>!c.isNew), extra=courses.filter(c=>c.isNew);
const extraFolder=extra.filter(c=>c.cat==="extra"), lessons=extra.filter(c=>c.type==="lesson");
assert.equal(courses.length,77,"77 lessons in test build (45 base + 4 extra + 28 Takken exam)");
assert.equal(base.length,45,"45 base lessons");
assert.equal(extra.length,32,"32 draft lessons (4 extra + 28 Takken exam)");
assert.equal(extraFolder.length,4,"4 extra-folder draft lessons");
assert.equal(lessons.length,28,"28 Takken exam lessons");
assert.equal(categories.length,10,"10 category folders");
for(const id of ["extra","kenri","seigen","zei"])assert.ok(catIds.includes(id),id+" folder present");
assert.equal(new Set(ids).size,77,"unique lesson ids");
const lessonDist={};for(const c of lessons)lessonDist[c.cat]=(lessonDist[c.cat]||0)+1;
assert.deepEqual(lessonDist,{kenri:14,seigen:8,zei:6},"lesson distribution 権利関係14 / 法令上の制限8 / 税・その他6");
let quizTotal=0;
for (const c of base){
 assert.ok(catIds.includes(c.cat),c.id+" category valid");
 for(const key of ["title","goal","scenario","evidence","correct","risk","reason","record"])assert.ok(c[key],c.id+" "+key+" present");
 const quiz=quizFor(c);assert.equal(quiz.length,4);
 for (const q of quiz){assert.equal(q.choices.length,4);assert.ok(q.answer>=0&&q.answer<4);assert.ok(q.explanation)}
 quizTotal+=quiz.length+(draftContent[c.id]?.extraQuiz.length||0);
}
for (const c of extraFolder){
 assert.equal(c.cat,"extra",c.id+" in extra folder");
 assert.ok(c.title&&c.goal,c.id+" title/goal present");
 assert.equal(c.status,"unconfirmed",c.id+" is an unconfirmed draft");
 const quiz=quizFor(c);
 const expected=c.type==="trial"?5:(c.extraQuiz||[]).length;
 assert.equal(quiz.length,expected,c.id+" quiz size");
 for (const q of quiz){assert.equal(q.choices.length,4);assert.ok(q.answer>=0&&q.answer<4)}
 quizTotal+=quiz.length;
}
for (const c of lessons){
 assert.ok(["kenri","seigen","zei"].includes(c.cat),c.id+" in a Takken exam folder");
 assert.ok(c.title&&c.goal,c.id+" title/goal present");
 assert.equal(c.status,"unconfirmed",c.id+" is an unconfirmed draft");
 assert.equal(quizFor(c).length,0,c.id+" has no grading quiz (self-check only)");
 assert.equal((c.extraQuiz||[]).length,2,c.id+" carries 2 course-specific self-check questions");
 for (const q of c.extraQuiz){assert.equal(q.choices.length,4);assert.ok(q.answer>=0&&q.answer<4);assert.equal(new Set(q.choices).size,4)}
 assert.ok(c.body&&c.body.story&&c.body.story.scenes.length>=3,c.id+" story-first body present");
 quizTotal+=c.extraQuiz.length;
}
assert.equal(quizTotal,337,"337 course questions (180 generated + 90 base-specific + 5 trial + 6 reading + 56 lesson self-check)");
assert.equal(drillSets.length,4,"4 drill sets");
let drillTotal=0;
for (const d of drillSets){
 assert.equal(d.questions.length,25,d.id+" has 25 questions");
 for (const q of d.questions){assert.ok(q.statement&&q.explanation,d.id+" question fields");assert.equal(typeof q.answer,"boolean")}
 drillTotal+=d.questions.length;
}
assert.equal(drillTotal,100,"100 drill questions (4 fields x 25)");
// Mock exams are standalone practice (like drills): never counted in course
// totals, progress aggregation, or completion.
assert.equal(mockExams.length,2,"2 mock exams");
assert.deepEqual(mockExams.map(x=>x.id),["mock_exam_01","mock_exam_02"],"mock exam ids in order");
let examTotal=0;
for (const x of mockExams){
 assert.equal(x.status,"unconfirmed",x.id+" is an unconfirmed draft");
 assert.equal(x.questions.length,50,x.id+" has 50 questions");
 const dist={};for(const q of x.questions)dist[q.field]=(dist[q.field]||0)+1;
 assert.deepEqual(dist,{"宅建業法":20,"権利関係":14,"法令上の制限":8,"税・その他":8},x.id+" field distribution matches the real exam");
 for (const q of x.questions){assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert.ok(q.answer>=0&&q.answer<4);assert.ok(q.question&&q.explanation)}
 examTotal+=x.questions.length;
}
assert.ok(readFileSync(new URL("../assets/app.js",import.meta.url),"utf8").includes("mockExams"),"app.js wires the mock exams");
for(const f of ["index.html","assets/app.js","assets/styles.css","assets/content-draft.js"]){assert.ok(readFileSync(new URL("../"+f,import.meta.url),"utf8").length>100,f+" exists")}
assert.ok(readFileSync(new URL("../index.html",import.meta.url),"utf8").includes("assets/app.js"));
console.log("PASS:",courses.length,"courses,",quizTotal,"course questions +",drillTotal,"drill questions =",quizTotal+drillTotal,"total,",categories.length,"folders +",examTotal,"mock-exam questions (unconfirmed draft, not counted in course totals)");

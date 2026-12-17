import {readFileSync} from "node:fs";
import {courses,categories,quizFor} from "../assets/courses.js";
import {draftContent} from "../assets/content-draft.js";
import assert from "node:assert/strict";
const ids=courses.map(c=>c.id), catIds=categories.map(c=>c.id);
const base=courses.filter(c=>!c.isNew), extra=courses.filter(c=>c.isNew);
assert.equal(courses.length,49,"49 lessons in test build (45 base + 4 extra)");
assert.equal(base.length,45,"45 base lessons");
assert.equal(extra.length,4,"4 extra draft lessons");
assert.equal(categories.length,7,"7 category folders");
assert.ok(catIds.includes("extra"),"extra folder present");
assert.equal(new Set(ids).size,49,"unique lesson ids");
let quizTotal=0;
for (const c of base){
 assert.ok(catIds.includes(c.cat),c.id+" category valid");
 for(const key of ["title","goal","scenario","evidence","correct","risk","reason","record"])assert.ok(c[key],c.id+" "+key+" present");
 const quiz=quizFor(c);assert.equal(quiz.length,4);
 for (const q of quiz){assert.equal(q.choices.length,4);assert.ok(q.answer>=0&&q.answer<4);assert.ok(q.explanation)}
 quizTotal+=quiz.length+(draftContent[c.id]?.extraQuiz.length||0);
}
for (const c of extra){
 assert.equal(c.cat,"extra",c.id+" in extra folder");
 assert.ok(c.title&&c.goal,c.id+" title/goal present");
 assert.equal(c.status,"unconfirmed",c.id+" is an unconfirmed draft");
 const quiz=quizFor(c);
 const expected=c.type==="trial"?5:(c.extraQuiz||[]).length;
 assert.equal(quiz.length,expected,c.id+" quiz size");
 for (const q of quiz){assert.equal(q.choices.length,4);assert.ok(q.answer>=0&&q.answer<4)}
 quizTotal+=quiz.length;
}
assert.equal(quizTotal,281,"281 quiz questions (180 generated + 90 course-specific + 5 trial + 6 reading)");
for(const f of ["index.html","assets/app.js","assets/styles.css","assets/content-draft.js"]){assert.ok(readFileSync(new URL("../"+f,import.meta.url),"utf8").length>100,f+" exists")}
assert.ok(readFileSync(new URL("../index.html",import.meta.url),"utf8").includes("assets/app.js"));
console.log("PASS:",courses.length,"courses,",quizTotal,"quiz questions,",categories.length,"folders");

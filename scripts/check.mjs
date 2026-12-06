import {readFileSync} from "node:fs";
import {courses,categories,quizFor} from "../assets/courses.js";
import assert from "node:assert/strict";
const ids=courses.map(c=>c.id), catIds=categories.map(c=>c.id);
assert.equal(courses.length,45,"45 lessons in rebuilt demo");
assert.equal(categories.length,6,"6 category folders");
assert.equal(new Set(ids).size,45,"unique lesson ids");
for (const c of courses){
 assert.ok(catIds.includes(c.cat),c.id+" category valid");
 for(const key of ["title","goal","scenario","evidence","correct","risk","reason","record"])assert.ok(c[key],c.id+" "+key+" present");
 const quiz=quizFor(c);assert.equal(quiz.length,4);
 for (const q of quiz){assert.equal(q.choices.length,4);assert.ok(q.answer>=0&&q.answer<4);assert.ok(q.explanation)}
}
for(const f of ["index.html","assets/app.js","assets/styles.css"]){assert.ok(readFileSync(new URL("../"+f,import.meta.url),"utf8").length>100,f+" exists")}
assert.ok(readFileSync(new URL("../index.html",import.meta.url),"utf8").includes("assets/app.js"));
console.log("PASS:",courses.length,"courses,",courses.length*4,"quiz questions,",categories.length,"folders");

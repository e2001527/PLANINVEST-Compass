/* Validate assets/content-draft.js (test-build draft content).
   Run scripts/convert-drafts.mjs first. The production check (check.mjs)
   stays untouched and must still pass on its own. */
import assert from "node:assert/strict";
import {courses, quizFor} from "../assets/courses.js";
import {draftContent, newCourses, drillSets, mockExams} from "../assets/content-draft.js";

let extraQuizTotal = 0;
for (const c of courses.filter((c) => !c.isNew)) {
  const d = draftContent[c.id];
  assert.ok(d, `${c.id}: expansion missing`);
  assert.equal(d.status, "unconfirmed", `${c.id}: status`);
  assert.equal(d.goal, c.goal, `${c.id}: goal must match courses.js (facts unchanged)`);
  assert.ok(d.explanation.length >= 150, `${c.id}: explanation too short (${d.explanation.length})`);
  assert.ok(d.terms.length >= 2 && d.terms.every((t) => t.term && t.def), `${c.id}: terms`);
  assert.equal(d.steps.length, 4, `${c.id}: steps must be 4`);
  assert.equal(d.pitfalls.length, 3, `${c.id}: pitfalls must be 3`);
  assert.ok(d.keywords.length >= 4, `${c.id}: keywords`);
  assert.ok(d.extraQuiz.length >= 1 && d.extraQuiz.length <= 2, `${c.id}: extraQuiz 1-2`);
  for (const q of d.extraQuiz) {
    assert.equal(q.choices.length, 4, `${c.id}: quiz choices`);
    assert.ok(q.answer >= 0 && q.answer < 4, `${c.id}: quiz answer range`);
    assert.equal(new Set(q.choices).size, 4, `${c.id}: quiz choices unique`);
  }
  extraQuizTotal += d.extraQuiz.length;
  assert.equal(quizFor(c).length, 4, `${c.id}: base quiz still generated`);
  if (c.cat === "takken") {
    assert.ok(d.story, `${c.id}: story-first section present`);
    assert.ok(d.story.title, `${c.id}: story title`);
    assert.ok(d.story.scenes.length >= 3, `${c.id}: story scenes >= 3 (${d.story.scenes.length})`);
    for (const s of d.story.scenes) assert.ok(s.text.length > 0, `${c.id}: story scene text`);
  }
}
const takkenWithStory = courses.filter((c) => !c.isNew && c.cat === "takken" && draftContent[c.id].story);
assert.equal(takkenWithStory.length, 17, "all 17 Takken courses carry a story");
assert.equal(Object.keys(draftContent).length, 45, "45 expansions");
assert.equal(extraQuizTotal, 90, "90 extra quiz questions (45 courses x 2)");

assert.equal(newCourses.length, 32, "32 new courses (4 extra-folder + 28 Takken exam lessons)");
const ids = new Set(courses.filter((c) => !c.isNew).map((c) => c.id));
for (const n of newCourses) {
  assert.ok(!ids.has(n.id), `${n.id}: must not collide with existing ids`);
  assert.equal(n.status, "unconfirmed", `${n.id}: status`);
  assert.ok(n.goal && n.body.explanation && n.body.terms.length >= 2 && n.body.steps.length === 4 && n.body.pitfalls.length === 3, `${n.id}: body shape`);
}
for (const n of newCourses.filter((n) => n.type !== "lesson")) {
  assert.equal(n.cat, "extra", `${n.id}: goes to the extra folder`);
}
const lessonCourses = newCourses.filter((n) => n.type === "lesson");
assert.equal(lessonCourses.length, 28, "28 Takken exam lessons");
const lessonDist = {};
for (const n of lessonCourses) {
  lessonDist[n.cat] = (lessonDist[n.cat] || 0) + 1;
  assert.ok(n.body.story && n.body.story.title, `${n.id}: story title`);
  assert.ok(n.body.story.scenes.length >= 3, `${n.id}: story scenes >= 3 (${n.body.story.scenes.length})`);
  for (const s of n.body.story.scenes) assert.ok(s.text.length > 0, `${n.id}: story scene text`);
  assert.equal(n.extraQuiz.length, 2, `${n.id}: 2 course-specific questions`);
}
assert.deepEqual(lessonDist, {kenri: 14, seigen: 8, zei: 6}, "lesson distribution");
assert.equal(drillSets.length, 4, "4 drill sets");
for (const d of drillSets) {
  assert.equal(d.questions.length, 25, `${d.id}: 25 questions`);
  assert.equal(d.questions.filter((q) => q.answer).length, 12, `${d.id}: 12 true statements`);
  assert.equal(d.questions.filter((q) => !q.answer).length, 13, `${d.id}: 13 false statements`);
  for (const q of d.questions) assert.ok(q.statement && q.explanation, `${d.id}: statement + explanation`);
}
const trial = newCourses.find((n) => n.id === "trial_compliance_intro");
assert.ok(trial && trial.type === "trial" && trial.quizOverride.length === 5 && trial.passScore === 5, "trial: 5-question full-marks mini-test");
for (const q of trial.quizOverride) assert.ok(q.explanation, "trial: every question carries an explanation");
const readings = newCourses.filter((n) => n.type === "reading");
assert.equal(readings.length, 3, "3 Salesforce x THE Model reading courses");
assert.equal(readings.reduce((s, n) => s + n.extraQuiz.length, 0), 6, "6 reading-course quiz questions");

assert.equal(mockExams.length, 2, "2 mock exams");
assert.deepEqual(mockExams.map((x) => x.id), ["mock_exam_01", "mock_exam_02"], "mock exam ids in order");
for (const x of mockExams) {
  assert.equal(x.status, "unconfirmed", `${x.id}: status`);
  assert.equal(x.questions.length, 50, `${x.id}: 50 questions`);
  const dist = {};
  for (const q of x.questions) {
    dist[q.field] = (dist[q.field] || 0) + 1;
    assert.equal(q.choices.length, 4, `${x.id}: choices`);
    assert.equal(new Set(q.choices).size, 4, `${x.id}: choices unique`);
    assert.ok(q.answer >= 0 && q.answer < 4, `${x.id}: answer range`);
    assert.ok(q.topic && q.level && q.explanation, `${x.id}: topic/level/explanation`);
  }
  assert.deepEqual(dist, {"宅建業法": 20, "権利関係": 14, "法令上の制限": 8, "税・その他": 8}, `${x.id}: field distribution`);
}

console.log("PASS: 45 expansions (90 extra quiz), 32 new courses (trial 5Q + readings 6Q + 28 Takken lessons with stories), 4 drill sets x 25, 2 mock exams x 50 (unconfirmed), goals identical to courses.js, 17 Takken stories");

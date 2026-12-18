import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../python.html", import.meta.url), "utf8");
const js = await readFile(new URL("../python-course.js", import.meta.url), "utf8");
const css = await readFile(new URL("../python-course.css", import.meta.url), "utf8");

test("Python course has twelve lessons and the expected learning topics", () => {
  assert.match(js, /const lessons=/);
  assert.match(html, /id="lessonList"/);
  for (const topic of ["input(", "range(1, 6)", "while count", "tools.append", "person.get", "calculate_total", "ValueError", "expenses = [120, 85, 45]"]) {
    assert.ok(js.includes(topic), "missing Python lesson content: " + topic);
  }
});

test("progress is local and reset is confirmed", () => {
  assert.match(js, /localStorage\.setItem/);
  assert.match(js, /confirm\(/);
});

test("lesson content is rendered as text, not injected as HTML", () => {
  assert.match(js, /textContent=l\[2\]/);
  assert.doesNotMatch(js, /\.innerHTML\s*=/);
  assert.match(html, /aria-live="polite"/);
});

test("each Python lesson includes a practical task, steps, criteria and sample output", () => {
  assert.match(js, /const practiceTasks=/);
  assert.match(js, /practiceTasks\.length/);
  for (const id of ["practiceTitle", "practiceSteps", "practiceCriteria", "practiceExample"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(js, /item\.textContent=value/);
  assert.doesNotMatch(js, /\.innerHTML\s*=/);
});

test("Python course uses one isolated stylesheet instead of conflicting global layers", () => {
  const stylesheets = [...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(stylesheets, ["./python-course.css", "./assets/css/route-theme-matrix.css"]);
  for (const legacy of ["experience.css", "studio.css", "experience-next.css", "atelier.css", "field-notes.css", "brand-refresh.css", "editorial-rebuild.css", "workspace-visual-system.css"]) {
    assert.ok(!html.includes(legacy), "legacy visual layer still loaded: " + legacy);
  }
  assert.match(css, /--py-accent:\s*#50d5c7/);
  assert.match(css, /:root\[data-theme="light"\]/);
  assert.match(css, /@media \(max-width: 680px\)/);
  assert.match(css, /@media \(max-width: 380px\)/);
  assert.match(css, /overflow-wrap:\s*anywhere/);
});

test("Python course theme toggle uses the shared dark/light preference safely", () => {
  assert.match(html, /id="themeToggle"/);
  assert.match(html, /route-theme-mode\.js/);
  assert.match(html, /id="themeToggle"/);
  assert.match(html, /visual-themes\.js/);
});

test("Python lessons support direct links from global search", () => {
  assert.match(js, /params\.get\("lesson"\)/);
  assert.match(js, /target<lessons\.length/);
});


test("Python course includes a code-rendered six-chapter lesson player", () => {
  for (const id of ["pythonScenePlayer", "pythonScenePlay", "pythonSceneTimeline", "pythonSceneCode", "pythonSceneTerminal", "pythonSceneCaption", "pythonSceneChapterList", "pythonSceneFullscreen"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing player element: " + id);
  }
  assert.match(js, /chapters\.length!==6/);
  assert.match(js, /scenes\.length!==24/);
  assert.match(js, /duration!==175/);
  assert.match(js, /requestAnimationFrame/);
  assert.match(js, /replaceChildren/);
  assert.doesNotMatch(js, /\.innerHTML\s*=/);
  assert.doesNotMatch(js, /\beval\s*\(/);
  assert.match(css, /python-scene-stage/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});
test("Python scene player exposes keyboard and accessible playback controls", () => {
  for (const id of ["pythonScenePlay", "pythonSceneBack", "pythonSceneForward", "pythonSceneSpeed", "pythonSceneCaptions", "pythonSceneFullscreen"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing playback control: " + id);
  }
  assert.match(js, /event\.code==="Space"/);
  assert.match(js, /event\.code==="ArrowLeft"/);
  assert.match(js, /event\.code==="ArrowRight"/);
});

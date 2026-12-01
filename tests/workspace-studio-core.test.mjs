import test from "node:test";
import assert from "node:assert/strict";
import {
  PROMPT_SCHEMA, MAX_PROMPTS, BUILTIN_PROMPTS, normalizeSearchTerm,
  validatePrompts, createPromptRecord, parsePromptImport, mergePrompts,
  serializePromptExport, validateSessions, sessionToMarkdown
} from "../assets/js/workspace-studio-core.mjs";

const validPrompt = {id:"custom-prompt-0001",title:"آزمایش",category:"learning",description:"نمونه",content:"این یک الگوی آزمایشی است.",createdAt:"2026-12-02T00:00:00.000Z",updatedAt:"2026-12-02T00:00:00.000Z"};
const validSession = {id:"session-test-0001",title:"گفت‌وگوی آزمایشی",createdAt:"2026-12-02T00:00:00.000Z",updatedAt:"2026-12-02T00:00:00.000Z",messages:[{role:"user",content:"سلام"},{role:"assistant",content:"درود"}]};

test("built-in prompts are useful, bounded and do not contain executable markup",()=>{
 assert.ok(BUILTIN_PROMPTS.length>=5);
 for(const prompt of BUILTIN_PROMPTS){assert.ok(prompt.title.length<=80);assert.ok(prompt.content.length<=4000);assert.ok(!/<script|javascript:/i.test(prompt.content));}
});
test("normalization handles Persian and Arabic letter variants and ZWNJ",()=>{
 assert.equal(normalizeSearchTerm("يادگيرى‌ و كُد"),"یادگیری و کد");
});
test("custom prompt records validate with bounded fields and unique identifiers",()=>{
 assert.equal(validatePrompts([validPrompt])[0].content,validPrompt.content);
 assert.throws(()=>validatePrompts([{...validPrompt,content:"x".repeat(4001)}]));
 assert.throws(()=>validatePrompts([validPrompt,validPrompt]),/شناسه/);
 assert.throws(()=>validatePrompts([{...validPrompt,category:"remote-exec"}]));
 assert.throws(()=>validatePrompts([{...validPrompt,id:"x"}]));
});
test("prompt creation uses a fresh identifier and timestamps",()=>{
 const prompt=createPromptRecord({title:"عنوان",category:"engineering",description:"توضیح",content:"متن"},()=>"prompt-custom-unique-01");
 assert.equal(prompt.id,"prompt-custom-unique-01");assert.equal(prompt.category,"engineering");assert.ok(Date.parse(prompt.createdAt));
});
test("prompt import verifies schema version and enforces byte limits",()=>{
 const valid=JSON.stringify({schema:PROMPT_SCHEMA,version:1,prompts:[validPrompt]});
 assert.equal(parsePromptImport(valid).length,1);
 assert.throws(()=>parsePromptImport('{"schema":"wrong","version":1,"prompts":[]}'));
 assert.throws(()=>parsePromptImport("x".repeat(100*1024+1)),/اندازه/);
 assert.throws(()=>parsePromptImport("{"));
});
test("prompt export round-trips the versioned schema",()=>{
 const exported=serializePromptExport([validPrompt]);const parsed=JSON.parse(exported);
 assert.equal(parsed.schema,PROMPT_SCHEMA);assert.equal(parsed.version,1);assert.equal(parsePromptImport(exported)[0].id,validPrompt.id);
});
test("prompt merge deduplicates collisions and enforces a collection cap",()=>{
 const merged=mergePrompts([validPrompt],[validPrompt]);assert.equal(merged.length,2);assert.notEqual(merged[0].id,merged[1].id);
 const full=Array.from({length:MAX_PROMPTS},(_,i)=>({...validPrompt,id:"custom-prompt-"+String(i).padStart(4,"0")}));
 assert.throws(()=>mergePrompts(full,[validPrompt]),/ظرفیت/);
});
test("sessions accept only user and assistant messages with bounded content",()=>{
 assert.equal(validateSessions([validSession]).length,1);
 assert.throws(()=>validateSessions([{...validSession,messages:[{role:"system",content:"no"}]}]));
 assert.throws(()=>validateSessions([{...validSession,messages:[{role:"user",content:"x".repeat(12001)}]}]));
 assert.throws(()=>validateSessions([{...validSession,messages:[]}]));
 assert.throws(()=>validateSessions([validSession,validSession]),/شناسه/);
});
test("sessions export to readable Markdown without HTML interpretation",()=>{
 const markdown=sessionToMarkdown({...validSession,messages:[{role:"user",content:"<img src=x onerror=alert(1)>"},{role:"assistant",content:"پاسخ"}]});
 assert.match(markdown,/## شما/);assert.match(markdown,/<img src=x onerror=alert\(1\)>/);assert.match(markdown,/## دستیار/);
});

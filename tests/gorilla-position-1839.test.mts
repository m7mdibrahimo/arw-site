import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrections, gorillaNotControlRoom } from "../scripts/news-qa.ts";

test("«sitting at Gorilla» is behind the curtain, not a control room (#1839)", () => {
  const bad = "لو كان فينس جالسا في غرفة التحكم، لتعرض أحدهم للطرد.";
  assert.equal(gorillaNotControlRoom(bad, "I know if Vince was still sitting at Gorilla, someone would've gotten fired."), "لو كان فينس جالسا خلف الستار في منطقة Gorilla، لتعرض أحدهم للطرد.");
  for (const src of ["Vince sat in the control room, not at Gorilla.", "He praised Gorilla Monsoon.", ""]) assert.equal(gorillaNotControlRoom(bad, src), bad);
});

test("human error, Adam Pearce, no respect (#1839)", () => {
  assert.equal(applyCorrections("الخطأ ناجم عن عنصر بشري، وظهر أدم بيرس."), "الخطأ ناجم عن خطأ بشري، وظهر آدم بيرس.");
  assert.equal(applyCorrections("أكد أنه لا يملك أي احترام لمن يقلدون الآخرين."), "أكد أنه لا يحترم من يقلدون الآخرين.");
});

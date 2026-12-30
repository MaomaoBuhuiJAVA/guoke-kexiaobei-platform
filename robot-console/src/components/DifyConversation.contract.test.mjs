import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Execute the actual component handlers with synthetic request/response boundaries.
// No browser, running app, Dify session, credentials or model service is required.
function handler(file, name, context) {
  const source = readFileSync(new URL(file, import.meta.url), "utf8");
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function find(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) return node;
    return ts.forEachChild(node, find);
  }
  const fn = find(tree);
  assert.ok(fn, name);
  const { outputText } = ts.transpileModule(fn.getText(tree), {
    compilerOptions: {target:ts.ScriptTarget.ES2022},
  });
  return runInNewContext(outputText + "\n" + name, context, {filename:file});
}

function transport() {
  const requests = [];
  const context = {
    webUserId:"synthetic-session",
    fetch: async (url, options) => {
      requests.push({url, ...options});
      return {ok:true};
    },
    readAiChatResponse: async () => ({provider:"native", reply:"已完成", workflowState:context.nextState}),
  };
  return {context, requests};
}

test("SciencePet 在文字和附件间延续教学草稿，语音隔离，清空后不再发送旧稿", async () => {
  const {context, requests} = transport();
  const pet = "./SciencePet.tsx";
  const state = {task:"lesson", query:"中班实验", draft:"第一版"};
  const ref = {current:undefined};
  Object.assign(context, {
    FormData, nativeWorkflowStateRef:ref, nextState:state, noteErrorAction() {},
    requestErrorTraceId() {}, chatFailureIssue() {}, clearChatHistory() {},
    normalizeVoiceCallReply: text => text, voiceReplyMode: () => "brief",
    historyKey:null, window:{confirm:()=>true}, messageIdRef:{current:3}, setMessages() {},
  });
  const ask = handler(pet, "requestAssistantReply", context);
  const history = [{role:"user", content:"中班实验"}];
  await ask("生成教案", []);
  assert.equal(ref.current, state);
  assert.equal(JSON.parse(requests[0].body).workflowState, undefined);
  await ask("换成小班", history);
  const second = JSON.parse(requests[1].body);
  assert.deepEqual(second.workflowState, state);
  assert.deepEqual(second.history, history);
  assert.equal(second.userId, context.webUserId);
  await ask("分析附件", history, undefined, undefined, new File(["样例"], "demo.txt"));
  const form = requests[2].body;
  assert.deepEqual(JSON.parse(form.get("workflowState")), state);
  assert.deepEqual(JSON.parse(form.get("history")), history);
  assert.equal(form.get("userId"), context.webUserId);
  assert.equal(form.get("attachment").name, "demo.txt");
  context.nextState = {task:"voice", query:"你好"};
  await ask("你好", [], undefined, undefined, undefined, undefined, true);
  assert.equal(JSON.parse(requests[3].body).workflowState, undefined);
  assert.equal(ref.current, state);
  handler(pet, "handleClearChatHistory", context)();
  assert.equal(ref.current, undefined);
  await ask("新话题", []);
  assert.equal(JSON.parse(requests[4].body).workflowState, undefined);
  for (const request of requests) {
    assert.equal(request.url, "/api/ai-chat");
    assert.equal(request.method, "POST");
    assert.equal(request.headers.Accept, "text/event-stream");
  }
});

test("FloatingChat 的园所问答保留最近八条历史并接收流式结果", async () => {
  const {context, requests} = transport();
  const file = "./FloatingChat.tsx";
  const source = readFileSync(new URL(file, import.meta.url), "utf8");
  assert.match(source, /const history = useMemo\(\(\) => messages\.slice\(-8\), \[messages\]\)/);
  let messages = Array.from({length:10}, (_,i)=>({role:i%2 ? "assistant" : "user",content:String(i)}));
  Object.assign(context, {
    history:messages.slice(-8), loading:false, setInput() {}, setLoading() {},
    setMessages(update) { messages = update(messages); },
    readAiChatResponse: async (_response, onEvent) => {
      onEvent({type:"delta", delta:"功能"});
      assert.equal(messages.at(-1).content, "功能");
      return {reply:"功能室资料"};
    },
  });
  await handler(file, "sendMessage", context)("有哪些功能室？");
  assert.equal(requests[0].url, "/api/ai-chat");
  assert.equal(requests[0].method, "POST");
  assert.equal(requests[0].headers.Accept, "text/event-stream");
  assert.deepEqual(JSON.parse(requests[0].body), {
    message:"有哪些功能室？", history:context.history, userId:context.webUserId,
  });
  assert.equal(messages.at(-1).content, "功能室资料");
});

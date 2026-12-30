import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { prepareSpeechAudio, stopAudioPlayback } from "../lib/voice-session.ts";

const component = fs.readFileSync(path.resolve("src/components/SciencePet.tsx"), "utf8");
const home = fs.readFileSync(path.resolve("src/components/AgentHome.tsx"), "utf8");
const styles = fs.readFileSync(path.resolve("app/globals.css"), "utf8");

test("uses the same 科小贝 chat from the focused home page", () => {
  assert.match(home, /import \{ SciencePet \} from "@\/components\/SciencePet"/);
  assert.match(home, /<SciencePet accountId=\{initialUser\?\.id\}\s*\/>/);
  assert.doesNotMatch(home, /className="pet-chat"/);
});

test("keeps the conversation scrollable instead of dropping earlier messages", () => {
  assert.doesNotMatch(component, /messages\.slice\(-8\)/);
  assert.match(component, /window\.addEventListener\("kexiaobei:open"/);
  assert.match(component, /<Link className="pet-message__lab-link" href=\{link\.href\}/);
});

test("keeps the external home-page open event listener available", () => {
  assert.match(component, /useLayoutEffect\(\(\) => \{[\s\S]*?window\.addEventListener\("kexiaobei:open"/);
  assert.match(component, /__kexiaobeiOpenRequested/);
});

test("anchors the chat window to the draggable pet instead of the viewport", () => {
  assert.match(styles, /\.pet-chat\s*\{[\s\S]*?position:\s*absolute[\s\S]*?right:\s*calc\(100% \+ 14px\)/);
  assert.match(styles, /\.science-pet\.is-left \.pet-chat\s*\{[\s\S]*?left:\s*calc\(100% \+ 14px\)/);
  assert.match(component, /style=\{positionReady \? \{ right: position\.right, bottom: position\.bottom \} : undefined\}/);
  assert.match(component, /setDock\(\{[\s\S]*?left: centerX < window\.innerWidth \/ 2/);
  assert.match(styles, /\.science-pet\.is-top \.pet-chat\s*\{[\s\S]*?top:\s*calc\(100% \+ 14px\)/);
});

test("keeps touch dragging available on mobile pointers", () => {
  assert.match(component, /if \(event\.pointerType === "mouse" && event\.button !== 0\) return;/);
  assert.match(component, /event\.currentTarget\.setPointerCapture\(event\.pointerId\)/);
});

test("does not lock the home-page pet away from its inline drag position", () => {
  const homePetRule = styles.match(/\.home-page \.science-pet\s*\{([\s\S]*?)\}/)?.[1] ?? "";
  assert.doesNotMatch(homePetRule, /\b(?:position|top|right|left|bottom):[^;]*!important/);
});

test("keeps the pet position stable during SSR hydration before applying mobile placement", () => {
  assert.match(component, /const \[position, setPosition\] = useState<PetPosition>\(\{ right: 18, bottom: 10 \}\);/);
  assert.match(component, /const \[positionReady, setPositionReady\] = useState\(false\);/);
  assert.match(component, /useLayoutEffect\(\(\) => \{[\s\S]*?requestAnimationFrame\([\s\S]*?if \(window\.innerWidth <= 1023\) \{[\s\S]*?positionRef\.current = mobilePosition;[\s\S]*?setPosition\(mobilePosition\);[\s\S]*?setPositionReady\(true\);/);
  assert.match(component, /setPositionReady\(true\);/);
  assert.doesNotMatch(component, /useState<PetPosition>\(\(\) => \{\s*const isMobile = typeof window/);
});

test("gives the 科小贝 chat a full usable mobile viewport instead of a half-height panel", () => {
  assert.match(styles, /\.pet-chat__messages\s*\{[\s\S]*?flex:\s*1[\s\S]*?max-height:\s*none/);
  assert.match(styles, /\.pet-chat\s*\{[\s\S]*?max-height:\s*min\(640px,\s*calc\(100dvh - 154px\)[^;]*;/);
  assert.match(styles, /@media \(max-width: 720px\)[\s\S]*?\.pet-chat\s*\{[\s\S]*?height:\s*min\(680px,\s*calc\(100dvh - 84px\)[^;]*;/);
  assert.match(styles, /\.pet-chat\s*\{\s*position:\s*fixed;[\s\S]*?left:\s*6px;[\s\S]*?width:\s*auto;[\s\S]*?max-width:\s*none;/);
});

test("keeps generated lesson plans readable inside the chat bubble", () => {
  assert.match(component, /className="pet-message__markdown"/);
  assert.match(styles, /\.pet-message__markdown\s+h1,[\s\S]*?font-size:\s*12px/);
  assert.match(styles, /\.pet-message__markdown\s+ul,[\s\S]*?padding-left:\s*18px/);
});

test("renders only validated image and document downloads", () => {
  assert.match(component, /files\?: AiChatOutputFile\[\];/);
  assert.match(component, /import \{[^}]*\bbuildAiChatDocumentDownloadUrl\b[^}]*\bbuildAiChatImageDownloadUrl\b[^}]*\} from "@\/lib\/ai-chat-download";/);
  assert.match(component, /message\.files\?\.length/);
  assert.match(component, /className="pet-message__output-files"/);
  const files = component.slice(component.indexOf("message.files.map("), component.indexOf('className="pet-message__output-file-action"'));
  assert.match(files, /const downloadUrl = file\.type === "image" \? buildAiChatImageDownloadUrl\(file\) : buildAiChatDocumentDownloadUrl\(file\);\s*if \(!downloadUrl\) return null;/);
  assert.match(files, /<a\s+className="pet-message__output-file"\s+download\s+href=\{downloadUrl\}/);
  assert.doesNotMatch(component, /href=\{file\.url\}/);
  assert.match(files, /aria-label=\{`下载文件 \$\{file\.name\}`\}/);
  assert.match(styles, /\.pet-message__output-file\s*\{/);
});

// Exercise actual event handlers with fake browser resources, without evaluating
// JSX or mounting the application. Select declarations by name, not source order.
const source = ts.createSourceFile("SciencePet.tsx", component, ts.ScriptTarget.Latest, true);
const declarations = new Map();
function collect(node) {
  if (ts.isFunctionDeclaration(node)) declarations.set(node.name.text, node.getText(source));
  if (ts.isVariableDeclaration(node)) declarations.set(node.name.getText(source), "const " + node.getText(source) + ";");
  ts.forEachChild(node, collect);
}
collect(source);
function handler(name, dependencies, globals) {
  const body = [...dependencies, name].map(key => {
    assert.ok(declarations.has(key), "Missing SciencePet declaration: " + key);
    return declarations.get(key);
  }).join("\n");
  const {outputText} = ts.transpileModule(body, {compilerOptions: {target:ts.ScriptTarget.ES2022}});
  return runInNewContext(outputText + "\n" + name, globals);
}

async function selectAttachment(file, browser = {}) {
  const state = {files: [file], value: file.name, previews: []};
  const change = handler("handleAttachmentChange", [
    "ATTACHMENT_MIME_BY_EXTENSION", "VIDEO_ATTACHMENT_EXTENSIONS", "ATTACHMENT_TYPE_MISMATCH_NOTICE",
    "DIRECT_VIDEO_ATTACHMENT_NOTICE", "UNSUPPORTED_ATTACHMENT_NOTICE", "MAX_ATTACHMENT_BYTES",
    "MAX_IMAGE_INPUT_BYTES", "VISION_IMAGE_TARGET_BYTES", "attachmentExtension", "attachmentValidationMessage",
    "compressVisionImage",
  ], {
    File, attachmentPreviewUrlRef: {current: null},
    URL: {createObjectURL: value => {state.previews.push(value); return "blob:photo";}},
    setAttachmentPreviewUrl: value => {state.preview = value;},
    setSelectedAttachment: value => {state.selected = value;},
    setAttachmentNotice: value => {state.notice = value;},
    ...browser,
  });
  await change({target: state, currentTarget: state});
  return state;
}

test("rejects oversized originals and oversized compressed output before preview", async () => {
  const mb = 1024 * 1024;
  for (const [name,type,size,notice] of [
    ["file.pdf","application/pdf",4*mb+1,/附件不能超过 4MB/],
    ["file.png","image/png",12*mb+1,/图片不能超过 12MB/],
    ["file.png","image/png",4*mb+1,/图片压缩后仍超过 4MB/],
  ]) {
    const result = await selectAttachment({name, type, size});
    assert.equal(result.value, "");
    assert.match(result.notice, notice);
    assert.equal(result.selected, undefined);
    assert.deepEqual(result.previews, []);
  }
  assert.match(component, /className="pet-chat__attachment-notice" role="alert"/);
});

test("rejects direct video and MIME-extension conflicts before creating a local preview", async () => {
  for (const [name, type, notice] of [
    ["clip.mp4", "", /暂不支持直接上传视频/],
    ["clip.png", "video/mp4", /暂不支持直接上传视频/],
    ["lesson.pdf", "image/png", /附件类型与文件扩展名不一致/],
  ]) {
    const result = await selectAttachment({name, type, size: 40});
    assert.equal(result.value,"");
    assert.match(result.notice,notice);
    assert.equal(result.selected,undefined);
    assert.deepEqual(result.previews,[]);
  }
});

// Native vision accepts small images directly (see native-workflow/attachments.test.ts).
// Validate that the preview and the sent file always refer to the same bytes.
test("preserves small originals and scales down large images for vision", async () => {
  const small = new File(["small"],"tiny.png",{type:"image/png"});
  const direct = await selectAttachment(small);
  assert.equal(direct.selected,small);
  assert.deepEqual(direct.previews,[small]);
  let closed = false;
  const bitmap = {width:3600,height:2400,close:()=>{closed=true;}};
  const canvas = {
    getContext:()=>({drawImage:(...args)=>{canvas.drawn=args;}}),
    toBlob:(done,type)=>done(new Blob(["compressed"],{type})),
  };
  const reduced = await selectAttachment({name:"photo.jpg",type:"image/jpeg",size:5_000_000}, {
    createImageBitmap:async()=>bitmap, document:{createElement:()=>canvas},
  });
  assert.deepEqual(canvas.drawn, [bitmap,0,0,1800,1200]);
  assert.ok(closed);
  assert.equal(reduced.selected.name,"photo.webp");
  assert.equal(reduced.selected.type,"image/webp");
  assert.equal(await reduced.selected.text(),"compressed");
  assert.deepEqual(reduced.previews,[reduced.selected]);
});

test("adds assistant-only copy and Xunfei speech actions without changing user bubbles", () => {
  assert.match(component, /import \{[^}]*\bCopy\b[^}]*\bVolume2\b[^}]*\} from "lucide-react"/);
  assert.match(component, /function handleCopyMessage\(/);
  assert.match(component, /function toggleMessageSpeech\(/);
  assert.match(
    component,
    /\{message\.role === "assistant" \? \([\s\S]*?className="pet-message__actions"[\s\S]*?\) : null\}/,
  );
  assert.match(component, /aria-label=\{[^}]*复制回复/);
  assert.match(component, /aria-label=\{[^}]*播放回复/);
});

test("keeps phone calls isolated from press-and-hold recognition and cleans up on close", () => {
  assert.match(component, /\bPhoneCall\b/);
  assert.match(component, /const callRecognitionRef = useRef<SpeechRecognitionLike \| null>\(null\)/);
  assert.match(component, /function startVoiceCall\(/);
  assert.match(component, /const stopAllVoice = useCallback\(/);
  assert.match(component, /onClick=\{startVoiceCall\}/);
  assert.match(component, /onClick=\{handleCloseChat\}/);
  assert.match(component, /disabled=\{busy \|\| callPhase !== "idle"/);
  assert.match(component, /className="pet-call"/);
});

test("does not mark ordinary chat requests as voice calls", () => {
  const ordinaryChatCall = component.match(
    /const reply = await requestAssistantReply\(\s*content,[\s\S]*?targetResourceId,\s*(true|false),\s*\);/,
  );
  assert.ok(ordinaryChatCall, "ordinary sendMessage request should be present");
  assert.equal(ordinaryChatCall[1], "false");

  const voiceCallTranscript = component.match(
    /const reply = await requestAssistantReply\(\s*transcript,[\s\S]*?undefined,\s*true,\s*\);/,
  );
  assert.ok(voiceCallTranscript, "voice-call transcript request should be present");
});

test("uses a stable voice cleanup callback when the chat component unmounts", () => {
  assert.match(component, /const stopAllVoice = useCallback\(/);
  assert.match(component, /stopAllVoice\(\{ resetUi: false \}\)/);
  assert.match(component, /\[stopAllVoice\]/);
});

function playback(playSpeechClip) {
  const state = {
    AbortController, Audio: class {}, prepareSpeechAudio, stopAudioPlayback, playSpeechClip,
    ttsAbortRef:{}, audioRef:{}, audioObjectUrlRef:{}, callAudioElementRef:{},
    speakerEnabledRef:{current:true}, isCurrentVoiceCall:()=>true, stopActiveAudio:()=>{},
    setCallNotice: value => {state.notice=value;},
    URL:{createObjectURL:()=>"blob:old", revokeObjectURL:url=>state.revoked.push(url)}, revoked:[],
  };
  state.play = handler("playSpeech", ["toSpeechText"], state);
  return state;
}

test("releases a rejected audio play only when the clip and URL are still current", async () => {
  for (const superseded of [false,true]) {
    const state = playback(async audio=>{
      if (superseded) {
        // iOS can reuse the same audio element for a later clip.
        state.ttsAbortRef.current.abort();
        state.audioObjectUrlRef.current="blob:new";
        audio.src="blob:new";
      }
      throw new Error("autoplay rejected");
    });
    assert.equal(await state.play("测试",{audioBlob:new Blob(),callSessionId:1}), false);
    if (superseded) {
      assert.equal(state.audioRef.current.src,"blob:new");
      assert.equal(state.audioObjectUrlRef.current,"blob:new");
      assert.deepEqual(state.revoked,[]);
      assert.equal(state.notice,undefined);
    } else {
      assert.equal(state.audioRef.current,null);
      assert.equal(state.audioObjectUrlRef.current,null);
      assert.deepEqual(state.revoked,["blob:old"]);
      assert.match(state.notice,/语音暂时不可用/);
    }
  }
});

test("ignores stale recognition callbacks and applies call errors only to the current session", () => {
  assert.match(
    component,
    /function setVoiceCallError\(sessionId: number, message: string\) \{\s*const session = callSessionRef\.current;\s*if \(!isCurrentVoiceCall\(sessionId\)\) return;/,
  );
  assert.match(
    component,
    /recognition\.onerror = \(event\) => \{\s*if \(callRecognitionRef\.current !== recognition \|\| !isCurrentVoiceCall\(sessionId\)\) return;/,
  );
  assert.match(
    component,
    /recognition\.onend = \(\) => \{\s*if \(callRecognitionRef\.current !== recognition\) return;\s*callRecognitionRef\.current = null;[\s\S]*?!isCurrentVoiceCall\(sessionId\)/,
  );
});

test("wires call recognition to the tested transcript buffer and cancels it during cleanup", () => {
  // Timing, cumulative snapshots and cancellation are exercised in voice-transcript.test.ts.
  assert.match(component, /import \{ createVoiceTranscriptBuffer \} from "@\/lib\/voice-transcript"/);
  assert.match(component, /onFinal: text => \{void processVoiceCallTranscript\(text, sessionId\);\}/);
  assert.match(component, /recognition\.onresult = \(event\) => \{\s*if \(callRecognitionRef\.current !== recognition \|\| !isCurrentVoiceCallListening\(sessionId\)\) return;\s*transcriptBuffer\.update\(event\);/);
  assert.match(component, /const clearCallTimers = useCallback\(\(\) => \{\s*callTranscriptBufferRef\.current\?\.cancel\(\)/);
});

test("does not race recognition restart with the pending final call transcript", () => {
  assert.match(component, /const callListeningWantedRef = useRef\(false\)/);
  assert.match(
    component,
    /callListeningWantedRef\.current = false;[\s\S]*?if \(callRestartTimerRef\.current !== null\) \{[\s\S]*?window\.clearTimeout\(callRestartTimerRef\.current\)/,
  );
  assert.match(
    component,
    /current\.phase !== "listening"[\s\S]*?if \(transcriptBuffer\.end\(\)\) return;[\s\S]*?scheduleCallRecognitionRestart\(sessionId\)/,
  );
  assert.match(component, /if \(!isCurrentVoiceCallListening\(sessionId\) \|\| callRecognitionRef\.current\) return;/);
});

test("stops active call audio before unmuting into a fresh listening session", () => {
  assert.match(
    component,
    /if \(callMutedRef\.current\) \{\s*stopActiveAudio\(\);\s*clearCallTimers\(\);\s*const session = beginVoiceSession\(callSessionIdRef\.current\);/,
  );
});

test("cleans active voice work and pending lesson metadata when the pet button closes the chat", () => {
  const actions = [];
  const pendingLessonPlanRef = {current:{title:"沉浮"}};
  const click = handler("handlePetClick",[],{
    open:true, suppressClickRef:{current:false}, pendingLessonPlanRef,
    stopAllVoice:()=>actions.push("stop"), setOpen:value=>actions.push(value),
  });
  click();
  assert.deepEqual(actions,["stop",false]);
  assert.equal(pendingLessonPlanRef.current,null);
});

const sprite = fs.readFileSync(path.resolve("src/components/KexiaobeiSprite.tsx"),"utf8");

test("uses the same animated pet and motion state inside the call and on the floating button", () => {
  assert.match(component,/className="pet-call__pet-stage"[\s\S]*?<KexiaobeiSprite className="pet-call__pet" state=\{animationState\} \/>/);
  assert.match(component,/onClick=\{handlePetClick\}[\s\S]*?<KexiaobeiSprite state=\{animationState\} \/>/);
  assert.match(sprite,/science-pet__sprite \$\{className\}/);
  assert.match(styles,/\.pet-call__pet\s*\{[\s\S]*?image-rendering:\s*auto/);
});

test("ships the original 科小贝 artwork as transparent WebP animations with reduced-motion posters", () => {
  const assets = path.resolve("public/assets/pet-motion-v4");
  const manifest = JSON.parse(fs.readFileSync(path.join(assets,"manifest.json"),"utf8"));
  assert.match(manifest.source,/kexiaobei-lab-spritesheet-v3\.png$/);
  assert.match(sprite,/\/assets\/pet-motion-v4\/\$\{state\}/);
  assert.match(sprite,/<source media="\(prefers-reduced-motion: reduce\)" srcSet=\{`\$\{asset\}-poster\.webp`\}/);
  assert.match(sprite,/aria-label=\{labels\[state\]\}/);
  assert.match(component,/title="拖动科小贝，点击开始对话"/);
  assert.doesNotMatch(styles,/seedy-spritesheet-v10\.webp/);
  for (const state of ["idle","running-right","running-left","waiting","speaking","moving","working"]) {
    const animation = fs.readFileSync(path.join(assets, state+".webp"));
    const poster = fs.readFileSync(path.join(assets, state+"-poster.webp"));
    assert.equal(animation.length,manifest.states[state].bytes);
    assert.equal(animation.toString("ascii",8,16),"WEBPVP8X");
    assert.equal(animation[20]&0x12,0x12, state+" must have transparency and animation flags");
    assert.ok(animation.includes("ANMF"));
    assert.equal(poster.toString("ascii",8,12),"WEBP");
  }
});

test("uses the scoped Uiverse ghost loader instead of the square typing dots", () => {
  assert.match(component, /function ThinkingGhost\(\)/);
  assert.match(component, /className="thinking-ghost"/);
  assert.match(component, /const thinkingGhostPieces = \[[\s\S]*"top0"[\s\S]*"an18"/);
  assert.match(component, /data-piece=\{piece\}/);
  assert.match(styles, /\.thinking-ghost__body\s*\{[\s\S]*?grid-template-areas:/);
  assert.match(styles, /@keyframes thinking-ghost-up/);
  assert.doesNotMatch(styles, /#ghost\s*\{/);
});

test("keeps call bubbles between the voiceprint and the three call controls", () => {
  assert.match(component, /className="pet-call__messages"/);
  assert.match(component, /className="pet-call__bubble pet-call__bubble--assistant"/);
  assert.match(component, /className="pet-call__bubble pet-call__bubble--user"/);
  assert.match(component, /<ThinkingGhost \/>/);
  assert.match(component, /aria-label="扬声器"/);
  assert.match(component, /aria-label="结束通话"/);
  assert.match(component, /callPhase === "idle" \?/);
  assert.doesNotMatch(component, /className="pet-call__status"/);
  assert.doesNotMatch(component, /className="pet-call__turns"/);
});

test("re-measures the moving pet before placing the mobile chat window", () => {
  assert.match(
    component,
    /useLayoutEffect\(\(\) => \{\s*if \(!open\) return;\s*const frame = window\.requestAnimationFrame\(\(\) => \{/,
  );
  assert.match(component, /return \(\) => window\.cancelAnimationFrame\(frame\);\s*\}, \[open, position, autoWalk\]\);/);
});

test("starts each new voice turn with a fresh reply while retaining the latest chat context", () => {
  assert.match(component, /const messagesRef = useRef<PetMessage\[\]>\(messages\);/);
  assert.match(component, /useEffect\(\(\) => \{\s*messagesRef\.current = messages;\s*\}, \[messages\]\);/);
  assert.match(
    component,
    /setCallPhase\("thinking"\);\s*setCallReply\(""\);\s*setCallTranscript\(transcript\);/,
  );
  assert.match(component, /const history = messagesRef\.current\.filter\(message => message\.text\.trim\(\)\)\.slice\(-6\)\.map\(\(message\) => \(\{/);
});

test("uses the latest call speaker setting for every subsequent TTS clip", async () => {
  const muted = [];
  const state = playback(async audio=>{muted.push(audio.muted);return true;});
  const toggle = handler("toggleCallSpeaker",[],{...state, callSpeechQueueRef:{},setSpeakerEnabled:()=>{}});
  for (let i=0;i<3;i++) {
    await state.play("你好",{audioBlob:new Blob(),callSessionId:1});
    toggle();
  }
  assert.deepEqual(muted,[false,true,false]);
  assert.match(component,/speakerEnabledRef\.current = true;\s*setSpeakerEnabled\(true\);/);
});

test("keeps the supplied floating pixel-loader compact inside a message bubble and recolored leaf green", () => {
  assert.match(component, /className="thinking-ghost__scene"/);
  assert.match(styles, /\.thinking-ghost\s*\{[\s\S]*?width:\s*48px[\s\S]*?height:\s*48px/);
  assert.match(styles, /\.thinking-ghost__scene\s*\{[\s\S]*?width:\s*140px[\s\S]*?height:\s*140px[\s\S]*?scale:\s*0\.34/);
  assert.match(styles, /\.thinking-ghost__piece\[data-piece\^="top"\],[\s\S]*?background:\s*#4fb86b/);
  assert.match(styles, /\.thinking-ghost__shadow\s*\{[\s\S]*?width:\s*140px[\s\S]*?height:\s*140px[\s\S]*?transform:\s*rotateX\(80deg\)[\s\S]*?filter:\s*blur\(20px\)/);
});

test("keeps only the inner icon button outlined in the call controls", () => {
  const controlRule = styles.match(/\.pet-call__control\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  const endControlRule = styles.match(/\.pet-call__control--end\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  assert.doesNotMatch(controlRule, /\bborder\s*:/);
  assert.match(styles, /\.pet-call__control svg\s*\{[\s\S]*?border:\s*1px solid/);
  assert.doesNotMatch(endControlRule, /\bborder-color\s*:/);
});

test("keeps the call-card pet out of the compact floating-pet sprite rule", () => {
  assert.match(styles, /\.home-page \.science-pet__button \.science-pet__sprite\s*\{/);
  assert.doesNotMatch(styles, /\.home-page \.science-pet__sprite\s*\{/);
});

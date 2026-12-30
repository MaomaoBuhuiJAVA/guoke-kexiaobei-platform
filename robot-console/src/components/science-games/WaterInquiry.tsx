"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, Clipboard, MessageCircle, RotateCcw, Waves } from "lucide-react";
import { WATER_OBJECTS, type WaterObjectId } from "@/lib/science-games/water-world";
import { CLAY_QUESTION, classroomSummary, readyToVerify, type Prediction, type Predictions } from "@/lib/science-games/water-classroom";
import styles from "./WaterInquiry.module.css";

type WaterInquiryProps = {
  predictions: Predictions;
  observed: WaterObjectId[];
  predicting: boolean;
  onPredict: (id: WaterObjectId, prediction: Prediction) => void;
  onStart: () => void;
  onDrop: (ids: WaterObjectId[]) => void;
  onReset: () => void;
};

function SummaryActions({ text, onReset }: {
  text: string;
  onReset: () => void;
}) {
  const [feedback, setFeedback] = useState("");
  const fallback = useRef<HTMLTextAreaElement>(null);
  const [manual, setManual] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("已复制预测、模拟结果和教师追问。");
      setManual(false);
    } catch {
      setManual(true);
      setFeedback("请手动复制下方小结。");
      requestAnimationFrame(() => fallback.current?.select());
    }
  }

  return <>
    <div className={styles.actions}>
      <button className={styles.primary} type="button" onClick={copy}><Clipboard size={16} />复制小结</button>
      <button className={styles.secondary} type="button" onClick={onReset}><RotateCcw size={15} />再猜一次</button>
    </div>
    <p role="status" className={styles.feedback}>{feedback || "小结仅含本轮预测与模拟结果、教师追问。"}</p>
    {manual && <textarea aria-label="手动复制课堂小结" className={styles.manual} ref={fallback} readOnly rows={7} value={text} />}
  </>;
}

export function WaterInquiry({ predictions, observed, predicting, onPredict, onStart, onDrop, onReset }: WaterInquiryProps) {
  const remaining = WATER_OBJECTS.map(o => o.id).filter(id => !observed.includes(id));
  const summary = classroomSummary(predictions, observed);
  const progress = predicting ? Object.keys(predictions).length : observed.length;
  const clayCompared = observed.includes("clay-ball") && observed.includes("clay-boat");

  return <section className={styles.panel} aria-label="小组探究记录">
    <div className={styles.heading}>
      <h2>{predicting ? "先猜一猜" : summary ? "我们的发现" : "放进水里试一试"}</h2>
      <span role="status">{predicting ? "已预测" : "已观察"} {progress} / {WATER_OBJECTS.length}</span>
    </div>
    <div className={styles.legend} aria-hidden="true">
      <span>物体</span>
      {predicting ? <span>猜它会浮还是会沉？</span> : <><span>预测</span><span>模拟结果</span></>}
    </div>
    {WATER_OBJECTS.map(({ id, name, result }) => (
      <div key={id} className={styles.row}>
        <strong><span className={styles.swatch} data-material={id} />{name}</strong>
        {predicting ? <div className={styles.choices} role="group" aria-label={name + "的预测"}>
          {(["浮", "沉"] as const).map(choice => (
            <button type="button" key={choice} aria-pressed={predictions[id] === choice}
              aria-label={name + "会" + choice} onClick={() => onPredict(id, choice)}>
              {choice === "浮" ? <ArrowUp size={16} /> : <ArrowDown size={16} />}会{choice}
            </button>
          ))}
        </div> : <>
          <span className={styles.guess}>猜会{predictions[id]}</span>
          {observed.includes(id)
            ? <span className={styles.result}>{result}</span>
            : <button className={styles.drop} type="button" aria-label={"放入" + name} onClick={() => onDrop([id])}>
              <Waves size={15} />放入
            </button>}
        </>}
      </div>
    ))}
    {predicting
      ? <button className={styles.primary} type="button" disabled={!readyToVerify(predictions)} onClick={onStart}>
        <Check size={17} />开始验证
      </button>
      : !summary && <button className={styles.primary} type="button" onClick={() => onDrop(remaining)}>
        <Waves size={17} />{observed.length ? "放入剩余物体" : "全部放入水中"}
      </button>}
    <div className={styles.question}>
      <MessageCircle size={17} aria-hidden="true" />
      <div><strong>老师可以问</strong>
        <p>{predicting ? "哪两件物体用的橡皮泥一样多？猜猜它们会停在哪里？"
          : clayCompared ? CLAY_QUESTION
          : observed.length ? "它和你猜的一样吗？再放入一件，比一比它们停在哪里。"
          : "你想先试哪一件？怎样才算它浮起来了？"}</p>
      </div>
    </div>
    {summary && <SummaryActions text={summary} onReset={onReset} />}
  </section>;
}

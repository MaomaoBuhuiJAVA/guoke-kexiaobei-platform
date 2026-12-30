"use client";

import { useRef, useState } from "react";
import { ChevronDown, Lightbulb } from "lucide-react";
import styles from "./MagnetGame.module.css";

const materials = ["铁质回形针", "木块", "铝罐", "塑料积木"] as const;
type Recordings = Partial<Record<typeof materials[number], boolean>>;

export function MaterialComparison({guesses, observations, observing, onRecord}: {
  guesses: Recordings;
  observations: Recordings;
  observing: boolean;
  onRecord: (object: typeof materials[number], choice: boolean) => void;
}) {
  const complete = observing && materials.every(item => observations[item] !== undefined);
  return <>
    <p>{observing ? "把磁铁依次靠近物体，记录你看到的现象。" : "磁铁能把哪些物体吸起来？先记下小组的猜想。"}</p>
    {materials.map(item => (
      <div className={styles.material} key={item} role="group" aria-label={item}>
        <strong>{item}{observing && <small>猜{guesses[item] ? "能" : "不能"}吸起</small>}</strong>
        {[true, false].map(choice => {
          const text = observing ? choice ? "吸起来了" : "没吸起来" : choice ? "能吸起" : "不能吸起";
          return <button type="button" key={String(choice)} aria-label={item + text}
            aria-pressed={(observing ? observations : guesses)[item] === choice}
            onClick={() => onRecord(item, choice)}>{text}</button>;
        })}
      </div>
    ))}
    {complete && <p role="status" className={styles.conclusion}>铁质回形针和铝罐都是金属。这里的磁铁能吸起铁质回形针，吸不起铝罐。和你的观察一样吗？试着换个距离再看看。</p>}
  </>;
}

export function MagnetInquiry({onTry}: {onTry: () => void}) {
  const [open, setOpen] = useState(false);
  const [observing, setObserving] = useState(false);
  const [guesses, setGuesses] = useState<Recordings>({});
  const [observations, setObservations] = useState<Recordings>({});
  const panel = useRef<HTMLDivElement>(null);
  const filled = materials.every(item => guesses[item] !== undefined);
  const recorded = Object.keys(observations).length;
  function tryMaterials() {
    setObserving(true);
    setOpen(false);
    requestAnimationFrame(onTry);
  }
  function clear() {
    setGuesses({});
    setObservations({});
    setObserving(false);
    panel.current?.querySelector("button")?.focus();
  }

  return <div className={styles.inquiry} ref={panel}>
    <button type="button" aria-label={observing ? "核对猜想" : "先猜一猜"} aria-expanded={open} onClick={() => setOpen(!open)} className={styles.toggle}>
      <Lightbulb size={17} aria-hidden="true" />
      {observing ? "核对猜想" : "先猜一猜"}
      <span>{observing ? "已观察 " + recorded + " / 4" : "磁铁能吸起什么？"}</span>
      <ChevronDown size={17} aria-hidden="true"/>
    </button>
    {open && <div className={styles.panel}>
      <MaterialComparison guesses={guesses} observations={observations} observing={observing}
        onRecord={(item, choice) => {
          const save = observing ? setObservations : setGuesses;
          save(previous => ({...previous, [item]:choice}));
        }} />
      <div className={styles.actions}>
        {observing && <button type="button" onClick={clear}>重新猜</button>}
        <button type="button" disabled={!filled} onClick={tryMaterials}>
          {observing ? "回到实验台" : "去实验台试试"}
        </button>
      </div>
      <p>猜想和观察仅留在本页，重新开始会清空。</p>
    </div>}
  </div>;
}

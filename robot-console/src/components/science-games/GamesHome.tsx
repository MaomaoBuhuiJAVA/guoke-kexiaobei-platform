"use client";

import Image from "next/image";
import { useEffect, useSyncExternalStore } from "react";
import islandGames from "../../../public/assets/science-games/island/games.json";
import workshopGames from "../../../public/assets/science-games/workshop/games.json";
import Link from "next/link";
import { ArrowRight, Check, MoveUpRight } from "lucide-react";
import { accountStats } from "@/lib/science-games/progress";
import { useGameProgress } from "./GameProvider";
import { MagnetIllustration, ShadowIllustration, WaterIllustration } from "./HomeGameIllustrations";
import styles from "./GamesHome.module.css";

const starKey = "guoke.scienceIsland.levels.v1";

function readStars() {
  try { return localStorage.getItem(starKey); } catch { return null; }
}

function readWorkshopStars() {
  try {
    return workshopGames.map(({ id }) => {
      const mask = Number(localStorage.getItem("guoke.workshop.v1." + id)) & 7;
      return (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
    }).join("");
  } catch { return ""; }
}

const cards = [
  ...islandGames.map(game => ({ ...game, collection: "island", width: game.number < 9 ? 768 : 991, height: game.number < 9 ? 512 : 793 })),
  ...workshopGames.map(game => ({ ...game, collection: "workshop", width: 690, height: 460 })),
];

function subscribeStars(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener("pageshow", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("pageshow", refresh);
  };
}

function savedStars(raw: string | null): Record<number, number> {
  try { return JSON.parse(raw ?? "{}") ?? {}; } catch { return {}; }
}

export function GamesHome() {
  const stars = savedStars(useSyncExternalStore(subscribeStars, readStars, () => null));
  const workshopStars = useSyncExternalStore(subscribeStars, readWorkshopStars, () => "");
  const counts = { ...stars };
  workshopGames.forEach((game, i) => { counts[game.number] = Number(workshopStars[i]) || 0; });
  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (anchor.startsWith("island-") || anchor.startsWith("workshop-")) document.getElementById(anchor)?.scrollIntoView({block: "center"});
  }, []);
  const { progress } = useGameProgress();
  const stats = accountStats(progress);
  const magnetDone = stats.completedToday.includes("magnet");
  const waterDone = stats.completedToday.includes("water");
  const shadowDone = stats.completedToday.includes("shadow");

  return <div className={styles.home}>
    <section className={styles.introduction} aria-labelledby="games-heading">
      <div>
        <h1 id="games-heading">今天，玩点科学<span>。</span></h1>
      </div>
      <p className={styles.introNote}>这里有磁力、沉浮、光影和颜色。<br />选一个实验，直接动手玩。</p>
    </section>

    <article className={styles.colorCard}>
      <div className={styles.colorCopy}>
        <h2>七杯混色实验室</h2>
        <p>给空杯选一种颜色，拖动水杯倒一倒，看看会调出什么颜色。</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- The standalone HTML needs a document navigation. */}
        <a href="/games/play/color-lab" className={styles.colorButton}>开始混色<ArrowRight size={19} /></a>
      </div>
      <div className={styles.colorArt} aria-hidden="true"><span /><span /><span /></div>
    </article>

    <section className={styles.playCollection} aria-label="可以动手玩的小游戏">
      <article className={styles.magnetCard}>
        <div className={styles.magnetCopy}>
          <p className={styles.gameNumber}><span>01</span> 移动 · 吸附 · 打捞</p>
          <h2>磁力打捞</h2>
          <p className={styles.gameDescription}>拖动磁铁，把散落的小零件<br className={styles.desktopBreak} /> 一个个送回收集区。</p>
          {magnetDone && <span className={styles.finished}><Check size={13} /> 今天已完成</span>}
        </div>
        <div className={styles.magnetArt} aria-hidden="true"><MagnetIllustration /></div>
        <span className={styles.handwritten} aria-hidden="true">试试吸住它！<svg viewBox="0 0 64 34" fill="none"><path d="M3 6c17 1 32 16 53 16M49 13l10 9-11 7" /></svg></span>
        <Link href="/games/play/magnet" className={styles.playButton}>{magnetDone ? "再玩一次" : "开始打捞"}<ArrowRight size={20} /></Link>
        <span className={styles.ageNote}>3—6 岁 · 手指拖动</span>
      </article>

      <article className={styles.waterCard}>
        <div className={styles.waterCopy}>
          <p className={styles.gameNumber}><span>02</span> 拖动 · 落水 · 观察</p>
          <h2>沉浮实验室</h2>
          <p className={styles.gameDescription}>把物品放进水里，<br />看看它们会停在哪里。</p>
          {waterDone && <span className={styles.finished}><Check size={13} /> 今天已完成</span>}
        </div>
        <div className={styles.waterArt} aria-hidden="true"><WaterIllustration /></div>
        <Link href="/games/play/water" className={styles.waterButton}>{waterDone ? "再试一试" : "打开实验"}<MoveUpRight size={19} /></Link>
      </article>
    </section>

    <article className={styles.shadowCard}>
      <div className={styles.shadowCopy}>
        <p className={styles.gameNumber}><span>03</span> 移动 · 照亮 · 变形</p>
        <h2>影子工坊</h2>
        <p className={styles.gameDescription}>挪动小球和灯，<br />让墙上的影子刚刚好。</p>
        {shadowDone && <span className={styles.finished}><Check size={13} /> 今天已完成</span>}
      </div>
      <div className={styles.shadowArt} aria-hidden="true"><ShadowIllustration /></div>
      <Link href="/games/play/shadow" className={styles.shadowButton}>{shadowDone ? "再玩一次" : "打开灯光"}<ArrowRight size={18} /></Link>
    </article>

    <section className={styles.islandCollection} aria-label="更多动手科学游戏">
      {cards.map(game => (
        <article key={game.id} id={`${game.collection}-${game.id}`} className={styles.islandCard}
          style={{backgroundColor: game.bg, color: game.ink}}>
          <div className={styles.islandCopy}>
            <p className={styles.gameNumber}><span>{String(game.number + 3).padStart(2, "0")}</span>{game.verbs}
              {[1, 2, 3].includes(counts[game.number]) && <small>本机已过 {counts[game.number]}/3 关</small>}
            </p>
            <h2>{game.title}</h2>
            <p className={styles.gameDescription}>{game.description}</p>
          </div>
          <Image className={styles.islandArt} src={`/assets/science-games/${game.collection}/covers/${game.id}.webp`}
            width={game.width} height={game.height} alt="" unoptimized />
          <Link href={`/games/play/${game.id}`} aria-label={`开始${game.title}`}
            className={styles.islandEntry}>
            <span className={styles.islandButton} style={{backgroundColor: game.ink}}>
              {game.action}<ArrowRight size={18} />
            </span>
          </Link>
        </article>
      ))}
    </section>
  </div>;
}

import islandGames from "../../../../public/assets/science-games/island/games.json";
import styles from "./island.module.css";
import { notFound } from "next/navigation";
import { MagnetGame } from "@/components/science-games/MagnetGame";
import { WaterGame } from "@/components/science-games/WaterGame";
import { ShadowGame } from "@/components/science-games/ShadowGame";

export default async function GamePage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  if (gameId === "magnet") return <MagnetGame />;
  if (gameId === "water") return <WaterGame />;
  if (gameId === "shadow") return <ShadowGame />;
  const island = islandGames.find(game => game.id === gameId);
  if (island) return (
    <iframe key={island.id} className={styles.stage} title={island.title}
      src={`/assets/science-games/island/index.html?game=${island.id}`} allowFullScreen />
  );
  notFound();
}

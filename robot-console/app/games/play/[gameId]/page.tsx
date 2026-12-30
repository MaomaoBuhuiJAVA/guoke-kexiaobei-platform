import museumGames from "../../../../public/assets/science-games/museum/games.json";
import workshopGames from "../../../../public/assets/science-games/workshop/games.json";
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
  const workshop = workshopGames.find(game => game.id === gameId);
  const entry = island ?? workshop ?? museumGames.find(game => game.id === gameId);
  const collection = island ? "island" : workshop ? "workshop" : "museum";
  if (entry) return (
    <iframe key={entry.id} className={styles.stage} data-collection={collection} title={entry.title}
      src={`/assets/science-games/${collection}/index.html?game=${entry.id}`} allowFullScreen />
  );
  notFound();
}

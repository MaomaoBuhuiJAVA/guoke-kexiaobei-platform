async function startGame() {
  const response = await fetch("games.json");
  if (!response.ok) throw Error("游戏目录加载失败");
  const games = await response.json();
  const selected = games.find(g => g.id === requestedGame);
  if (!selected) { leaveGame(); return; }
  const id = selected.number;
  pages = games.map(g => [g.title, g.scene, g.description]);
  const names = ["sprite"];
  if (id === 1) names.push("wind", "vertical");
  else {
    names.push("desk", "field" + Math.floor((id - 2) / 3));
    if (![5, 6, 7].includes(id)) names.push("pieces");
  }
  await Promise.all(names.map(async key => {
    const img = new Image();
    img.src = key + ".webp";
    await img.decode();
    pics[key] = img;
  }));
  await document.fonts.load("24px fp").catch(() => {});
  enter(id);
  $("loading").hidden = true;
}
startGame().catch(() => {
  $("loading").querySelector("p").textContent = "实验材料没有加载好。";
  const retry = $("loading").querySelector("button");
  retry.hidden = false;
  retry.onclick = () => location.reload();
});

import island from "../../../public/assets/science-games/island/games.json";
import workshop from "../../../public/assets/science-games/workshop/games.json";
import museum from "../../../public/assets/science-games/museum/games.json";

const classics = [
  { id: "color-lab", title: "七杯混色实验室", number: -3 },
  { id: "magnet", title: "磁力打捞", number: -2 },
  { id: "water", title: "沉浮实验室", number: -1 },
  { id: "shadow", title: "影子工坊", number: 0 },
];
export const themes = [
  ["grid", "全部游戏"], ["force", "力与运动"], ["drop", "水与材料"],
  ["prism", "光与声音"], ["leaf", "自然生命"],
] as const;
export type Topic = (typeof themes)[number][0];
type Collection = "classic" | "island" | "workshop" | "museum";
type Entry = { id: string; title: string; number: number };
const directory = new Map<string, Entry & {collection: Collection}>();
function register(group: Collection, games: Entry[]) {
  for (const {id,title,number} of games) {
    if (directory.has(id)) throw new Error("Duplicate game " + id);
    directory.set(id, {id,title,number,collection:group});
  }
}
register("classic",classics);
register("island",island);
register("workshop",workshop);
register("museum",museum);

const covers: [string, Exclude<Topic, "grid">, number, string, string][] = [
  ["color-lab","prism",3,"#9761d1","两种颜色相遇会怎样？"],
  ["ramp","force",1,"#f17a39","怎样让小车停进车库？"],
  ["leaf","leaf",2,"#5cae4b","小绿虫藏在哪片叶子上？"],
  ["water","drop",4,"#2a9bdc","谁会浮起来，谁会沉下去？"],
  ["bubbles","drop",3,"#32a8c0","星星棒能吹出什么形状？"],
  ["moon","force",5,"#8064cf","在哪儿跳起来落得更晚？"],
  ["harvest","leaf",0,"#e88735","哪种菜长在地下？"],
  ["magnet","force",1,"#ef6552","磁铁能吸起哪些东西？"],
  ["lotus","drop",2,"#39ac78","两颗水珠碰到一起会怎样？"],
  ["shadow","prism",5,"#8059cb","把灯挪近，影子会变大吗？"],
  ["carousel","force",1,"#e47a37","怎样让木马转起来？"],
  ["bee","leaf",0,"#ec7f43","帮小蜜蜂把花粉送到家。"],
  ["footprints","leaf",0,"#5f9fcf","这些小脚印是谁留下的？"],
  ["ice","drop",4,"#368ddc","给冰穿件外套会怎样？"],
  ["beaks","leaf",2,"#46a278","谁的嘴能伸进花心？"],
  ["static","force",3,"#a269d1","气球怎样让头发竖起来？"],
  ["sieve","drop",1,"#de8141","摇一摇，哪颗豆子会掉下去？"],
  ["echo","prism",4,"#298cd6","听听回声，猜猜鱼在哪里。"],
  ["starlight","prism",5,"#8265c9","怎样点亮刺猬的星星灯？"],
  ["canal","drop",2,"#40a978","把水引到菜园里。"],
  ["balance","force",0,"#e6863c","两只熊怎样才能坐平？"],
  ["salt","drop",3,"#3da4c8","搅一搅，盐去哪儿了？"],
  ["gingko","leaf",2,"#7b9e2d","银杏树换了几次新衣？"],
  ["crane","force",4,"#eb8731","货箱怎么轻轻落到船上？"],
  ["ruler","prism",3,"#8d6bd7","尺子伸出多长，声音更高？"],
  ["frog","leaf",2,"#45a66b","小蝌蚪先长哪条腿？"],
  ["fossil","leaf",1,"#c5723d","骨头藏在岩层的哪里？"],
  ["wind","leaf",0,"#32a087","借一阵风，飞到小旗旁。"],
  ["mirrors","prism",5,"#7962c8","帮鼹鼠把光送到花心。"],
  ["pebbles","drop",2,"#219e93","石子能帮乌鸦喝到水吗？"],
  ["prints","leaf",3,"#a961af","沿着指纹小路走一走。"],
  ["laundry","drop",0,"#36a39e","哪条手巾干得快？"],
  ["flower","drop",2,"#279eb2","蓝色的水能爬上花瓣吗？"],
  ["bridge","force",1,"#de7840","一张纸能托住几辆车？"],
];
export const parkGames = covers.map(([id,topic,scene,color,question]) => {
  const game=directory.get(id);
  if (!game) throw new Error("Missing game " + id);
  const collection = game.collection;
  const folder = collection === "classic" ? "park" : collection;
  return {...game,topic,scene,color,question,anchor:`${collection}-${id}`,href:`/games/play/${id}`,
    image:`/assets/science-games/${folder}/covers/${id}.webp`};
});
export type ParkGame = (typeof parkGames)[number];

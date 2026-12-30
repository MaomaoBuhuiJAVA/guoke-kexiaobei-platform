import { WATER_OBJECTS, type WaterObjectId } from "./water-world";

export type Prediction = "浮" | "沉";
export type Predictions = Partial<Record<WaterObjectId, Prediction>>;

export function readyToVerify(predictions: Predictions) {
  return WATER_OBJECTS.every(({ id }) => !!predictions[id]);
}

export const CLAY_QUESTION = "同样多的橡皮泥，捏成球和捏成船，为什么停在水里的位置不一样？";

export function classroomSummary(predictions: Predictions, observed: WaterObjectId[]) {
  if (!readyToVerify(predictions) || !WATER_OBJECTS.every(({ id }) => observed.includes(id))) return "";
  return [
    "沉浮实验 · 小组预测与模拟结果（非实物观察）",
    ...WATER_OBJECTS.map(({ id, name, result }) => name + "：猜会" + predictions[id] + "，模拟中" + result + "。"),
    "模拟条件：橡皮泥球与船一样重，船口朝上且没有进水。",
    "教师追问：" + CLAY_QUESTION,
  ].join("\n");
}

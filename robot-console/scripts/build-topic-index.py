"""Build the optional classroom phrase index from public, reviewed Chinese labels.

Run from robot-console: python scripts/build-topic-index.py PATH_TO_BGE
The runtime never reads the ONNX weights, any user text or the school database.
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort

# Xenova/bge-small-zh-v1.5 (ModelScope revision 08d7186b7de51be7c12444137221ad96825593d6).
FILES = {
    "model_quantized.onnx": "15b717c382bcb518ba457b93ea6850ede7f4f1cd8937454aa06972366cd19bcc",
    "vocab.txt": "45bbac6b341c319adc98a532532882e91a9cefc0329aa57bac9ae761c27b291c",
}
# Separate the phrases from the target labels. The model selects a topic, then
# the allowed set for that topic prevents a high but incorrect cross-topic hit.
TOPICS = {
    "水循环": ("水蒸气成云下雨的水循环", ["水循环", "下雨的过程", "雨水的来历", "水汽循环", "蒸发成云"]),
    "磁石吸附": ("磁石和磁铁的吸引力", ["磁石吸附", "吸铁石", "磁力吸引", "磁石的吸引力", "磁石吸铁"]),
    "光线遮挡": ("遮挡光线形成影子", ["光线遮挡", "怎样形成影子", "光被挡住", "遮住光线", "影子的形成"]),
    "空气流动": ("空气流动形成风", ["空气流动", "风是怎么来的", "空气的流动", "流动的空气", "风的形成"]),
    "盐水浮力": ("盐水的浮力使鸡蛋浮起来", ["盐水浮力", "鸡蛋在盐水里", "食盐和鸡蛋", "盐水沉浮", "鸡蛋浮力"]),
}
NEGATIVES = ["水下照明", "海水蒸发晒盐", "石头会游泳", "磁铁发电", "地球公转"]


def build(folder):
    for name, digest in FILES.items():
        if hashlib.sha256((folder / name).read_bytes()).hexdigest() != digest:
            raise ValueError("Unexpected model asset: " + name)
    vocab = {s:i for i,s in enumerate((folder / "vocab.txt").read_text(encoding="utf8").splitlines())}
    labels = [pair[0] for pair in TOPICS.values()]
    allowed = {phrase:key for key, (_, phrases) in TOPICS.items() for phrase in phrases}
    samples = list(allowed) + NEGATIVES
    # These inputs contain only individual CJK characters present in the BERT
    # vocabulary. Fail on any unknown instead of approximating its tokens.
    raw = [[vocab["[CLS]"]] + [vocab[c] for c in s] + [vocab["[SEP]"]] for s in samples + labels]
    width = max(map(len, raw))
    ids = np.array([row + [0] * (width - len(row)) for row in raw], dtype=np.int64)
    feeds = dict(input_ids=ids, attention_mask=(ids != 0).astype(np.int64), token_type_ids=np.zeros_like(ids))
    session = ort.InferenceSession(str(folder / "model_quantized.onnx"), providers=["CPUExecutionProvider"])
    vectors = session.run(None, {i.name:feeds[i.name] for i in session.get_inputs()})[0][:, 0, :]
    vectors = vectors / np.linalg.norm(vectors, axis=1, keepdims=True)
    scores = vectors[:len(samples)] @ vectors[len(samples):].T
    entries = {}
    for text, score in zip(samples, scores):
        first, second = np.argsort(-score)[:2]
        best = list(TOPICS)[first]
        keep = best == allowed.get(text) and score[first] >= 0.68 and score[first]-score[second] >= 0.08
        print(text, best, round(float(score[first]), 3), "accept" if keep else "reject")
        if keep:
            entries[text] = best
    return entries


if __name__ == "__main__":
    target = Path(__file__).resolve().parents[1] / "src/data/science-topic-index.json"
    index = build(Path(sys.argv[1]))
    target.write_text(json.dumps(index, indent=2, ensure_ascii=False) + "\n", encoding="utf8")

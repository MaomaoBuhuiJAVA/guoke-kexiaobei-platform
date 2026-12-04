import {createHash} from "node:crypto";
import approvedBylines from "../data/approved-science-bylines.json";

type PublicMaterial = {author: string; id?: string; category?: string};
const classLabel = /(?:托|小|中|大)[零一二三四五六七八九十\d]*班/u;
const classPrefix = new RegExp(`^${classLabel.source}\\s*`, "u");
const fileAddress = /^(?:id|baseId|knowledgeBaseId|videoUrl|coverUrl|publicPath|externalUrl)$/u;
const approvals: Readonly<Record<string, string>> = approvedBylines;

function approvedNames({id, category, author}: PublicMaterial): string[] | null {
  if (!id || (category !== "科学诗" && category !== "科学故事") || !Object.hasOwn(approvals, id)) return null;
  // Approval applies to this exact historical credit, not future submissions or edits.
  const fingerprint = createHash("sha256").update(`${id}|${category}|${author}`).digest("hex");
  if (approvals[id] !== fingerprint) return null;
  const names = author.split("；").map(part => part.trim().replace(classPrefix, "")).filter(Boolean);
  return names.length && names.every(name => /^[\p{Script=Han}·]{2,8}$/u.test(name)) ? names : null;
}

/** Format public attribution without changing the source record or media addresses. */
export function publicScienceItem<T extends PublicMaterial>(item: T): T {
  if (!classLabel.test(item.author) || /老师|教师/u.test(item.author)) return item;
  const names = approvedNames(item);
  const byline = names?.join("、") ?? "小朋友";
  const firstName = item.author.replace(/^.*?(?:托|小|中|大)[零一二三四五六七八九十\d]*班\s*/u, "").match(/^[\p{Script=Han}·]{2,8}/u)?.[0];
  const hiddenNames = names ?? (firstName ? [firstName] : []);
  const redact = (value: unknown, key = ""): unknown => {
    if (typeof value === "string") {
      if (fileAddress.test(key)) return value;
      // Only the verbatim source credit in the prose gets the public byline. Do not
      // expand generic mentions of 小朋友 or disclose names in source filenames.
      return value.split(item.author)
        .map(part => hiddenNames.reduce((text, name) => text.replaceAll(name, "小朋友"), part))
        .join(key === "body" || key === "excerpt" ? byline : "小朋友");
    }
    if (Array.isArray(value)) return value.map(entry => redact(entry));
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([field, entry]) => [field, redact(entry, field)]));
    return value;
  };
  return {...redact(item) as T, author: byline};
}

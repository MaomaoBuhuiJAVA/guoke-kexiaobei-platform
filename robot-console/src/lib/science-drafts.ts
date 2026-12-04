import type { EXPERIMENT_FIELDS } from "./experiment-fields";
import type { ScienceCategory } from "./science-types";

export type ScienceDraftField = "title" | "ageLabel" | "topic" | "author" | "description" | "poemText" | typeof EXPERIMENT_FIELDS[number][0];
export type ScienceDraftFileField = "coverFile" | "poemFile" | "videoFile" | "supportingFile";

export type ScienceDraft = {
  accountId: string;
  id: string;
  category: ScienceCategory;
  fields: Record<ScienceDraftField, string>;
  files: Record<ScienceDraftFileField, File | null>;
  stepImages: Array<{ file: File; caption: string }>;
  // Changes only when the set/order of blobs changes, not on text edits.
  attachmentVersion: string;
};

type DraftRecord = Pick<ScienceDraft, "accountId" | "id" | "category" | "fields" | "attachmentVersion"> & {
  updatedAt: number;
  captions: string[];
};
export type ScienceDraftSummary = Pick<DraftRecord, "id" | "category" | "updatedAt"> & { title: string };
type LocalFile = { blob: Blob; name: string; lastModified: number };
type AttachmentRecord = Pick<ScienceDraft, "accountId" | "id"> & {
  files: Record<ScienceDraftFileField, LocalFile | null>;
  stepFiles: LocalFile[];
};
const DRAFTS = "drafts";
const ATTACHMENTS = "attachments";
const FILE_FIELDS = ["coverFile", "poemFile", "videoFile", "supportingFile"] as const;
const KEY = ["accountId", "id"];
let connection: Promise<IDBDatabase> | undefined;

export function createScienceDraft(accountId: string, category: ScienceCategory): ScienceDraft {
  return {
    accountId,
    id: crypto.randomUUID(),
    category,
    fields: { title: "", ageLabel: "", topic: "", author: "", description: "", poemText: "", objectives: "", materials: "", steps: "", principle: "", safety: "" },
    files: { coverFile: null, poemFile: null, videoFile: null, supportingFile: null },
    stepImages: [],
    attachmentVersion: "",
  };
}

export function hasScienceDraftContent({ fields, files, stepImages }: ScienceDraft): boolean {
  return Object.values(fields).some((value) => value.trim()) || Object.values(files).some(Boolean) || stepImages.length > 0;
}

export function updateScienceDraftAttachments(previous: ScienceDraft, next: ScienceDraft): ScienceDraft {
  if (FILE_FIELDS.some((field) => previous.files[field] !== next.files[field]) ||
      previous.stepImages.length !== next.stepImages.length ||
      previous.stepImages.some(({ file }, index) => file !== next.stepImages[index]?.file)) {
    return { ...next, attachmentVersion: crypto.randomUUID() };
  }
  return next;
}

function openDatabase(): Promise<IDBDatabase> {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("kexiaobei-science-drafts", 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore(DRAFTS, { keyPath: KEY }).createIndex("accountId", "accountId");
        db.createObjectStore(ATTACHMENTS, { keyPath: KEY });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const close = () => { db.close(); connection = undefined; };
        db.onversionchange = close;
        db.onclose = close;
        resolve(db);
      };
    }).catch((error) => { connection = undefined; throw error; });
  }
  return connection;
}

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function committed(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("Draft transaction aborted"));
  });
}

function pack(file: File): LocalFile;
function pack(file: File | null): LocalFile | null;
function pack(file: File | null): LocalFile | null {
  return file ? { blob: file, name: file.name, lastModified: file.lastModified } : null;
}

function unpack(file: LocalFile): File;
function unpack(file: LocalFile | null | undefined): File | null;
function unpack(file: LocalFile | null | undefined): File | null {
  return file ? new File([file.blob], file.name, { type: file.blob.type, lastModified: file.lastModified }) : null;
}

export async function saveScienceDraft(draft: ScienceDraft): Promise<void> {
  const { accountId, id, category, fields, files, stepImages, attachmentVersion } = draft;
  const updatedAt = Date.now();
  const db = await openDatabase();
  const tx = db.transaction([DRAFTS, ATTACHMENTS], "readwrite", { durability: "strict" });
  const done = committed(tx);
  const drafts = tx.objectStore(DRAFTS);
  const previous = drafts.get([accountId, id]) as IDBRequest<DraftRecord | undefined>;
  previous.onsuccess = () => {
    drafts.put({ accountId, id, category, fields, updatedAt, attachmentVersion, captions: stepImages.map(({ caption }) => caption) } satisfies DraftRecord);
    if (previous.result?.attachmentVersion !== attachmentVersion) {
      tx.objectStore(ATTACHMENTS).put({
        accountId, id,
        files: { coverFile: pack(files.coverFile), poemFile: pack(files.poemFile), videoFile: pack(files.videoFile), supportingFile: pack(files.supportingFile) },
        stepFiles: stepImages.map(({ file }) => pack(file)),
      } satisfies AttachmentRecord);
    }
  };
  await done;
}

export async function readScienceDraft(accountId: string, id: string): Promise<ScienceDraft | null> {
  const db = await openDatabase();
  const tx = db.transaction([DRAFTS, ATTACHMENTS]);
  const key = [accountId, id];
  const [draft, attachments] = await Promise.all([
    result<DraftRecord | undefined>(tx.objectStore(DRAFTS).get(key)),
    result<AttachmentRecord | undefined>(tx.objectStore(ATTACHMENTS).get(key)),
  ]);
  if (!draft) return null;
  const { category, fields, attachmentVersion, captions } = draft;
  return {
    accountId, id, category, fields, attachmentVersion,
    files: {
      coverFile: unpack(attachments?.files.coverFile), poemFile: unpack(attachments?.files.poemFile),
      videoFile: unpack(attachments?.files.videoFile), supportingFile: unpack(attachments?.files.supportingFile),
    },
    stepImages: attachments?.stepFiles.map((file, index) => ({ file: unpack(file), caption: captions[index] ?? "" })) ?? [],
  };
}

export async function listScienceDrafts(accountId: string): Promise<ScienceDraftSummary[]> {
  const db = await openDatabase();
  const records = await result<DraftRecord[]>(db.transaction(DRAFTS).objectStore(DRAFTS).index("accountId").getAll(accountId));
  return records.sort((left, right) => right.updatedAt - left.updatedAt)
    .map(({ id, category, updatedAt, fields }) => ({ id, category, updatedAt, title: fields.title.trim() }));
}

export async function deleteScienceDraft(accountId: string, id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([DRAFTS, ATTACHMENTS], "readwrite", { durability: "strict" });
  const done = committed(tx);
  for (const name of [DRAFTS, ATTACHMENTS]) tx.objectStore(name).delete([accountId, id]);
  await done;
}

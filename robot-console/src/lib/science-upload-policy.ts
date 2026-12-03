export const MAX_SCIENCE_UPLOAD_BYTES = 100 * 1024 * 1024;
export type UploadProgress = number | null | "saving";
export const uploadLabel = (value: UploadProgress) => value === "saving" ? "正在处理并保存文件…" : value === null || value === 100 ? "提交中…" : `正在上传 ${value}%`;

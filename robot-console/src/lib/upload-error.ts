export class OssUploadValidationError extends Error {
  constructor(message: string, public readonly status = 400) {super(message); this.name = "OssUploadValidationError";}
}

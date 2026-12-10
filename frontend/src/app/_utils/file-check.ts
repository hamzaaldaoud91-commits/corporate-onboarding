import { UiMessage } from '../_models/ui-message.models';

export type FileKind = 'pdf' | 'jpg' | 'png';

const SIGNATURES: readonly { kind: FileKind; bytes: readonly number[] }[] = [
  { kind: 'pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { kind: 'png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { kind: 'jpg', bytes: [0xff, 0xd8, 0xff] },
];

export function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot < 0 ? '' : fileName.slice(dot).toLowerCase();
}

export function kindOfExtension(extension: string): FileKind | null {
  switch (extension.toLowerCase()) {
    case '.pdf':
      return 'pdf';
    case '.jpg':
    case '.jpeg':
      return 'jpg';
    case '.png':
      return 'png';
    default:
      return null;
  }
}

export async function detectFileKind(file: Blob): Promise<FileKind | null> {
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const match = SIGNATURES.find((signature) => signature.bytes.every((byte, index) => head[index] === byte));
  return match?.kind ?? null;
}

export function describeKinds(extensions: readonly string[], lang: 'en' | 'ar' = 'en'): string {
  const order: FileKind[] = ['pdf', 'jpg', 'png'];
  const kinds = order.filter((kind) => extensions.some((extension) => kindOfExtension(extension) === kind));
  const names = kinds.map((kind) => kind.toUpperCase());
  if (names.length <= 1) return names.join('');
  if (lang === 'ar') return names.join(' أو ');
  return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export async function checkFile(file: File, accepted: readonly string[], maxSizeMb: number): Promise<UiMessage | null> {
  if (file.size === 0) return { key: 'files.empty' };

  const extension = extensionOf(file.name);
  if (!accepted.includes(extension)) {
    return { key: 'files.invalidType', params: { allowed: describeKinds(accepted), allowedAr: describeKinds(accepted, 'ar') } };
  }

  if (file.size > maxSizeMb * 1024 * 1024) return { key: 'files.tooLarge', params: { max: maxSizeMb } };

  const kind = await detectFileKind(file);
  if (kind === null || kind !== kindOfExtension(extension)) return { key: 'files.contentMismatch' };

  return null;
}

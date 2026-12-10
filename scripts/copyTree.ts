import fs from 'node:fs/promises';
import path from 'node:path';

export const copyTree = async (from: string, to: string): Promise<{ copied: number; skipped: number }> => {
  const result = { copied: 0, skipped: 0 };
  const items = await fs.readdir(from, { withFileTypes: true }).catch(() => null);
  if (!items) return result;
  await fs.mkdir(to, { recursive: true });
  for (const item of items) {
    const src = path.join(from, item.name);
    const dest = path.join(to, item.name);
    if (item.isDirectory()) {
      const sub = await copyTree(src, dest);
      result.copied += sub.copied;
      result.skipped += sub.skipped;
    } else if (item.isFile()) {
      try {
        await fs.copyFile(src, dest, fs.constants.COPYFILE_EXCL);
        result.copied++;
      } catch (err) {
        if (!(err instanceof Error && 'code' in err && err.code === 'EEXIST')) throw err;
        result.skipped++;
      }
    }
  }
  return result;
};

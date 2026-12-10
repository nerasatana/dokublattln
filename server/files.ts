import fs from 'node:fs/promises';

export const exists = (filePath: string): Promise<boolean> =>
  fs.access(filePath).then(
    () => true,
    () => false,
  );

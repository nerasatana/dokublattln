import fs from 'node:fs/promises';

export const exists = (filePath) =>
  fs.access(filePath).then(
    () => true,
    () => false,
  );

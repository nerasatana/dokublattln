// Small file helpers shared by the server and the scripts.

import fs from 'node:fs/promises';

/** true if the file or folder exists */
export const exists = (filePath) =>
  fs.access(filePath).then(
    () => true,
    () => false,
  );

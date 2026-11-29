import { useRef } from 'react';

// Shared logic of the upload lists (PhotosField, AttachmentsField): check the picked files, show them at
// once with status 'loading', upload them in parallel and record the result – or the error – per item.
// Items: { key, name, size, …, status: 'loading' | 'error' | undefined }. setItems must accept an updater
// function, so parallel uploads don't overwrite each other.

let nextKey = 1;
/** Unique React key for a list item (also for items loaded from an existing entry) */
export const newKey = () => nextKey++;

/**
 * max: allowed items; tooMany: message when more are picked. check(file): error text or ''.
 * prepare(file): extra fields while uploading (e.g. a preview URL). upload(file): the fields to store
 * once the server accepted it (e.g. { inboxId }).
 */
export function useUploadList({ items, setItems, max, tooMany, check, prepare = () => ({}), upload }) {
  const inputRef = useRef(null);
  const valid = items.filter((item) => item.status !== 'error');
  const full = valid.length >= max;

  const updateItem = (key, changes) =>
    setItems((prev) => prev.map((item) => (item.key === key ? { ...item, ...changes } : item)));

  async function start(file, key) {
    try {
      updateItem(key, { status: undefined, ...(await upload(file)) });
    } catch (err) {
      updateItem(key, { status: 'error', error: err.message });
    }
  }

  function handleFilesSelected(event) {
    const fileList = [...(event.target.files ?? [])];
    event.target.value = ''; // allow picking the same file again
    let remaining = max - valid.length;

    const added = fileList.map((file) => {
      const item = { key: newKey(), name: file.name, size: file.size };
      const error = check(file) || (remaining <= 0 && tooMany);
      if (error) return { ...item, status: 'error', error };
      remaining--;
      return { ...item, ...prepare(file), status: 'loading', file };
    });

    setItems((prev) => [...prev, ...added.map(({ file, ...rest }) => rest)]);
    for (const item of added) if (item.status === 'loading') start(item.file, item.key);
  }

  function remove(key) {
    setItems((prev) => prev.filter((item) => item.key !== key));
    inputRef.current?.focus(); // don't lose focus into nowhere
  }

  return { inputRef, valid, full, handleFilesSelected, remove };
}

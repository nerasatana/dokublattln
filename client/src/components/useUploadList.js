import { useCallback, useEffect, useRef } from 'react';

// Shared logic of PhotosField and AttachmentsField: check picked files, upload them in parallel and
// record the result or error per item. setItems must accept an updater (parallel uploads).

let nextKey = 1;
export const newKey = () => nextKey++;

/** Checks picked files in order: [{ file, error }], error '' = accepted; room = how many more fit. */
export function pickFiles(fileList, { room, check, tooMany }) {
  let remaining = room;
  return [...fileList].map((file) => {
    const error = check(file) || (remaining <= 0 ? tooMany : '');
    if (!error) remaining--;
    return { file, error };
  });
}

/** Preview URLs for picked files; all are released when the component goes away. */
export function usePreviewUrls() {
  const urls = useRef([]);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  return useCallback((file) => {
    const url = URL.createObjectURL(file);
    urls.current.push(url);
    return url;
  }, []);
}

// check(file): error text or ''; prepare(file): extra fields while uploading (e.g. a preview URL);
// upload(file): the fields to store once the server accepted it (e.g. { inboxId }).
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

    const added = pickFiles(fileList, { room: max - valid.length, check, tooMany }).map(({ file, error }) => {
      const item = { key: newKey(), name: file.name, size: file.size };
      if (error) return { ...item, status: 'error', error };
      return { ...item, ...prepare(file), status: 'loading', file };
    });

    setItems((prev) => [...prev, ...added.map(({ file, ...rest }) => rest)]);
    for (const item of added) if (item.status === 'loading') start(item.file, item.key);
  }

  function remove(key) {
    setItems((prev) => prev.filter((item) => item.key !== key));
    inputRef.current?.focus();
  }

  return { inputRef, valid, full, handleFilesSelected, remove };
}

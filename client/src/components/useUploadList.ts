import { useCallback, useEffect, useRef, type ChangeEvent, type Dispatch, type SetStateAction } from 'react';
import { errorMessage } from '../helpers.ts';

// Shared logic of PhotosField and AttachmentsField: check picked files, upload them in parallel and
// record the result or error per item. setItems must accept an updater (parallel uploads).

let nextKey = 1;
export const newKey = () => nextKey++;

/** One file in an upload list; while `status` is set it is uploading or failed. */
export interface UploadItem {
  key: number;
  name?: string;
  size?: number;
  status?: 'loading' | 'error';
  error?: string;
}

interface PickOptions {
  room: number;
  check: (file: File) => string;
  tooMany: string;
}

/** Checks picked files in order: [{ file, error }], error '' = accepted; room = how many more fit. */
export const pickFiles = (fileList: Iterable<File>, { room, check, tooMany }: PickOptions) => {
  let remaining = room;
  return [...fileList].map((file) => {
    const error = check(file) || (remaining <= 0 ? tooMany : '');
    if (!error) remaining--;
    return { file, error };
  });
};

/** Preview URLs for picked files; all are released when the component goes away. */
export const usePreviewUrls = () => {
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  return useCallback((file: Blob) => {
    const url = URL.createObjectURL(file);
    urls.current.push(url);
    return url;
  }, []);
};

// check(file): error text or ''; prepare(file): extra fields while uploading (e.g. a preview URL);
// upload(file): the fields to store once the server accepted it (e.g. { inboxId }).
interface UploadListOptions<T extends UploadItem> {
  items: T[];
  setItems: Dispatch<SetStateAction<T[]>>;
  max: number;
  tooMany: string;
  check: (file: File) => string;
  prepare?: (file: File) => Partial<T>;
  upload: (file: File) => Promise<Partial<T>>;
}

export const useUploadList = <T extends UploadItem>({
  items,
  setItems,
  max,
  tooMany,
  check,
  prepare = () => ({}),
  upload,
}: UploadListOptions<T>) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const valid = items.filter((item) => item.status !== 'error');
  const full = valid.length >= max;

  const updateItem = (key: number, changes: Partial<T>) =>
    setItems((prev) => prev.map((item) => (item.key === key ? { ...item, ...changes } : item)));

  const start = async (file: File, key: number) => {
    try {
      updateItem(key, { status: undefined, ...(await upload(file)) });
    } catch (err) {
      updateItem(key, { status: 'error', error: errorMessage(err) } as Partial<T>);
    }
  };

  const addFiles = (fileList: Iterable<File>) => {
    const added = pickFiles(fileList, { room: max - valid.length, check, tooMany }).map(({ file, error }) => {
      const item = { key: newKey(), name: file.name, size: file.size };
      if (error) return { item: { ...item, status: 'error', error } as T, file: null };
      return { item: { ...item, ...prepare(file), status: 'loading' } as T, file };
    });

    setItems((prev) => [...prev, ...added.map(({ item }) => item)]);
    for (const { item, file } of added) if (file) void start(file, item.key);
  };

  const handleFilesSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = [...(event.target.files ?? [])];
    event.target.value = ''; // allow picking the same file again
    addFiles(fileList);
  };

  const remove = (key: number) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
    inputRef.current?.focus();
  };

  return { inputRef, valid, full, addFiles, handleFilesSelected, remove };
};

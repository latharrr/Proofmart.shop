/** Hands dropped files from one page to /check. Kept only in this tab's memory: a statement is never written to disk here. */
let held: File[] = [];

export const holdFiles = (files: File[]) => {
  held = files;
};

export const takeFiles = () => {
  const files = held;
  held = [];
  return files;
};

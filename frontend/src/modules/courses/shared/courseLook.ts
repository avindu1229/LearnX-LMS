/** The colours of the course cards. */
export const courseColors = ['#2f54eb', '#d97706', '#0891b2', '#db2777', '#4d7c0f']

/** Every course always gets the same colour. */
export const courseColor = (id: number) => courseColors[id % courseColors.length]

/** A file size in words. Example: "2.4 MB". */
export const fileSize = (b?: number | null) =>
  b == null
    ? ''
    : b > 1_048_576
      ? `${(b / 1_048_576).toFixed(1)} MB`
      : `${Math.max(1, Math.round(b / 1024))} KB`

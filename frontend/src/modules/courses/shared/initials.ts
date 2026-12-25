/** The first letters of a name, for the round picture: "Nimal Perera" gives "NP". */
export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')

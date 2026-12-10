/**
 * Inisial dua kata pertama sebuah nama, mis. "Rani Kusuma Wardani" -> "RK".
 * Pola `.split(' ').slice(0, 2).map(...).join('')` ini tersalin di kedua shell
 * dan di daftar kontributor perkara (audit #13), jadi disatukan di sini.
 */
export const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

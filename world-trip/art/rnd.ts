export const seeded = (n: number) => () => { n = (n * 48271) % 2147483647; return n / 2147483647; };

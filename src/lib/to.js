const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** A link inside the site, whatever folder the site is hosted in. */
export const to = (path) => base + path;

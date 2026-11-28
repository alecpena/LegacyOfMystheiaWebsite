export const articlePath = (slug: string): string => `/article/${slug}`;
export const categoryPath = (id: string): string => `/category/${id}`;
export const searchPath = (q: string): string => `/search?q=${encodeURIComponent(q)}`;

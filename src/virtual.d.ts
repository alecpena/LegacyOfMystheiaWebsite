declare module 'virtual:archive' {
  const payload: import('./types/article').ArchivePayload;
  export default payload;
}

/** True in dev and preview builds (V1 Classic present); false in public builds (V2 only). Set in vite.config.ts. */
declare const __V1_ENABLED__: boolean;

function prefix(...args: any[]) {
  return ['[find]', ...args];
}

export const logger = {
  info: (...args: any[]) => {
    if (typeof __DEV__ !== 'undefined' && __DEV__) console.log(...prefix(...args));
  },
  warn: (...args: any[]) => console.warn(...prefix(...args)),
  error: (...args: any[]) => console.error(...prefix(...args)),
  debug: (...args: any[]) => {
    if (typeof __DEV__ === 'undefined' || !__DEV__) return;
    if (typeof console.debug === 'function') {
      console.debug(...prefix(...args));
    } else {
      console.log(...prefix('[debug]', ...args));
    }
  },
};

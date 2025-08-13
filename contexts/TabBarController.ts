type VisibilityListener = (visible: boolean) => void;

let currentVisible = true;
const listeners: VisibilityListener[] = [];

export const setTabBarVisible = (visible: boolean): void => {
  currentVisible = visible;
  for (const listener of listeners) {
    try {
      listener(visible);
    } catch (err) {
      // no-op
    }
  }
};

export const subscribeTabBarVisibility = (listener: VisibilityListener): (() => void) => {
  listeners.push(listener);
  return () => {
    const idx = listeners.indexOf(listener);
    if (idx !== -1) listeners.splice(idx, 1);
  };
};

export const getTabBarVisible = (): boolean => currentVisible;
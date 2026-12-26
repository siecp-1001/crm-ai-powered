const KEY = "rt_theme";

export const getTheme = () => {
  try {
    return localStorage.getItem(KEY) || "system";
  } catch {
    return "system";
  }
};

export function applyTheme(mode = getTheme()) {
  document.documentElement.dataset.theme = mode === "light" || mode === "dark" ? mode : "system";
}

export function setTheme(mode) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* storage can be unavailable; the choice just won't be remembered */
  }
  applyTheme(mode);
  window.dispatchEvent(new Event("themechange"));
}

export const isDark = () => {
  const t = document.documentElement.dataset.theme;
  return t === "dark" || (t !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
};
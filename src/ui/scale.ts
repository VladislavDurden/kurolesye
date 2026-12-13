export const ui = { k: 1 };

export const panelTop = (): number => window.innerHeight - 190 * ui.k;

export const fit = (): void => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  ui.k = Math.max(0.5, Math.min(1, w / 1180, h / 680));
  document.documentElement.style.setProperty('--k', String(ui.k));
  document.body.classList.toggle('tight', w / ui.k < 1150);
  document.body.classList.toggle('tiny', w < 900 || h < 520);
};

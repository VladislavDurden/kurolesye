import './ui/style.css';
import { Game } from './game';

const boot = document.getElementById('boot');
try {
  const game = new Game();
  boot?.remove();
  if (import.meta.env.DEV) (window as unknown as { game: Game }).game = game;
} catch (e) {
  const note = boot?.querySelector('small');
  if (note) note.textContent = 'Игра не запустилась: похоже, браузер не умеет WebGL или он выключен.';
  throw e;
}

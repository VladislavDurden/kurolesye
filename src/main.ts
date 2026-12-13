import './ui/style.css';
import { Game } from './game';

const game = new Game();
if (import.meta.env.DEV) (window as unknown as { game: Game }).game = game;

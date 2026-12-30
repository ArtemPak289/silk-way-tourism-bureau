import './styles/style.scss';
import './styles/mobile.scss';
import './styles/journeys.scss';
import { createApp } from './app.ts';

document.addEventListener('DOMContentLoaded', () => {
  const app = createApp();
  void app.init();
});

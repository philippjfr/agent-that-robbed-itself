import { liveDemo } from '../deck/liveDemo';

export default liveDemo({
  id: '19z-live',
  title: 'Live demo: contain',
  slug: 'contain',
  notes: 'Live Contain page of the demo app, embedded from the demos URL. Click Run with the mouse. The clicker still moves slides after you click inside the page, because the app forwards PageDown, PageUp and the arrow keys to the deck; keys typed into a text field stay in the app. If the page shows the start message, run cd demos && pixi run demos; the slide retries every few seconds. Use the Replay menu if the live run fails.',
});

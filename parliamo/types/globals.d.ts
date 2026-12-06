/* Type hints for the browser features and host objects the app uses that the standard DOM typings do not know.
   Only for `npm run typecheck:parliamo`; nothing here is shipped. */
declare const claude: any;
interface Window {
  claude?: any;
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
  webkitAudioContext?: typeof AudioContext;
  webkitOfflineAudioContext?: typeof OfflineAudioContext;
}
interface Navigator {
  standalone?: boolean;
}
/* Event handlers here read the element that received the event. */
interface EventTarget {
  closest(selector: string): HTMLElement | null;
  matches(selector: string): boolean;
  id: string;
}

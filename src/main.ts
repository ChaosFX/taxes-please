import '@fontsource/courier-prime/latin-400.css';
import '@fontsource/courier-prime/latin-700.css';
import '@fontsource/old-standard-tt/latin-400.css';
import '@fontsource/old-standard-tt/latin-700.css';
import '@fontsource/eb-garamond/latin-400.css';
import '@fontsource/eb-garamond/latin-400-italic.css';
import '@fontsource/eb-garamond/latin-600.css';
import '@fontsource/eb-garamond/latin-700.css';
import '@fontsource/caveat/latin-500.css';
import './ui/style.css';
import { ContentError } from './core/loader';
import { startApp } from './ui/app';
import { loadBundledCalendar, loadBundledContent, loadBundledTexts } from './ui/content';
import { UiTextError } from './ui/text';
import { errorView } from './ui/views';

const root = document.getElementById('app')!;
try {
  loadBundledTexts();
  startApp(root, loadBundledContent(), loadBundledCalendar());
} catch (e) {
  const msg = e instanceof ContentError || e instanceof UiTextError ? e.message : String(e);
  console.error(e);
  root.replaceChildren(errorView(msg));
}

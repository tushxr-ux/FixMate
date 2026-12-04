import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from '../../fixmate-app/src/astryx-themes';
import '../../fixmate-app/src/index.css';
import { ToastProvider } from '../../fixmate-app/src/context/ToastContext';
import Website from '../../fixmate-app/src/screens/public/Website';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <ToastProvider>
        <Website />
      </ToastProvider>
    </Theme>
  </StrictMode>,
);

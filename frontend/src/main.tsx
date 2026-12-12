import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/manrope';
import './index.css';
import App from './App';
import { AuthProvider } from './auth/AuthProvider';
import { ContentProvider } from './content/ContentProvider';
import { I18nProvider } from './i18n/I18nProvider';
import { ProgressProvider } from './progress/ProgressProvider';
import { AppProvider } from './state/AppProvider';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <ContentProvider>
        <AppProvider>
          <AuthProvider>
            <ProgressProvider>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </ProgressProvider>
          </AuthProvider>
        </AppProvider>
      </ContentProvider>
    </I18nProvider>
  </StrictMode>,
);

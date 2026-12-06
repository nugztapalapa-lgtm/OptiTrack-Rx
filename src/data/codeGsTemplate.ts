import codeGsSource from '../../Code.gs?raw';

export const CODE_GS_SOURCE = codeGsSource;

export const DEPLOYMENT_STEPS = [
  {
    step: '01',
    title: 'Open Google Sheet & Apps Script Editor',
    detail:
      'Open the target Google Sheet for eyewear orders, then navigate to Extensions → Apps Script.',
  },
  {
    step: '02',
    title: 'Paste Code.gs & Save',
    detail:
      'Replace the default Code.gs contents with the script below and press Ctrl+S / Cmd+S to save.',
  },
  {
    step: '03',
    title: 'Configure Script Properties',
    detail:
      'Open Project Settings (gear icon) → Script Properties → Add ADMIN_USER (administrator username) and ADMIN_PASS (administrator password or PIN). Optionally add ADMIN_EMAIL for registration alerts and TOKEN_SECRET.',
  },
  {
    step: '04',
    title: 'Deploy as Web App',
    detail:
      'Click Deploy → New deployment → Select type: Web app. Set "Execute as" to Me and "Who has access" to Anyone. Authorize permissions when prompted.',
  },
  {
    step: '05',
    title: 'Connect Web App URL',
    detail:
      'Copy the generated https://script.google.com/macros/s/.../exec URL and paste it into APPS_SCRIPT_URL in src/services/appsScript.ts (or save it directly in the connection settings below).',
  },
] as const;

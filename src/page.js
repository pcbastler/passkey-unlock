const HUE_DEGREES = 360;
// Close to the golden angle, so neighbouring hash values land far apart on the color wheel.
const HUE_STEP_DEGREES = 137;

/** Derives a stable accent hue from the project, so projects differ without configuration. */
export function projectHue(project) {
  const hash = [...project].reduce(
    (sum, character) => (sum * 31 + character.charCodeAt(0)) % HUE_DEGREES, 0,
  );
  return (hash * HUE_STEP_DEGREES) % HUE_DEGREES;
}

export const element = (id) => document.getElementById(id);

export function showView(id) {
  for (const view of document.querySelectorAll('section')) view.hidden = view.id !== id;
  clearError();
}

export function showDevice({ project, id }, name) {
  document.documentElement.style.setProperty('--project-hue', String(projectHue(project)));
  element('device-project').textContent = project;
  element('device-name').textContent = name;
  element('device-id').textContent = id;
  element('device').hidden = false;
}

export function showError(error) {
  element('error').textContent = error.message;
  element('error').hidden = false;
}

const clearError = () => { element('error').hidden = true; };

/** Runs `action` on click, blocks repeated clicks meanwhile and shows unexpected errors. */
export function onClick(id, action) {
  const button = element(id);
  button.addEventListener('click', async () => {
    button.disabled = true;
    clearError();
    try {
      await action();
    } catch (error) {
      showError(error);
    } finally {
      button.disabled = false;
    }
  });
}

const DIGIT_GROUP = /\d{4}(?=\d)/g;

const SHOW_BY_FORMAT = new Map([
  ['emoji', showEmojiCode],
  ['digits', showDigitCode],
]);

export const showUnlockCode = ({ format, code }) => SHOW_BY_FORMAT.get(format)(code);

function showEmojiCode(symbols) {
  element('emoji-code').replaceChildren(...symbols.map(symbolItem));
  showView('view-emoji-code');
}

function showDigitCode(digits) {
  element('digit-code').textContent = digits.replace(DIGIT_GROUP, '$& ');
  showView('view-digit-code');
}

function symbolItem({ symbol, name }) {
  const item = document.createElement('li');
  item.append(labelledSpan('symbol', symbol), labelledSpan('name', name));
  return item;
}

function labelledSpan(className, text) {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}

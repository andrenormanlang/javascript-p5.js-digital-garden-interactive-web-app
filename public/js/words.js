// The words that appear in the sky of the garden

const hint = document.querySelector("#hint");
let timer;

// Shows a message. Without a time it stays until the next one or until hush().
export function say(text, seconds = 0) {
  clearTimeout(timer);
  hint.textContent = text;
  hint.classList.remove("gone");
  if (seconds) timer = setTimeout(hush, seconds * 1000);
}

export function hush() {
  clearTimeout(timer);
  hint.classList.add("gone");
}

const aloud = document.querySelector("#aloud");
// Only for screen readers
export const tell = (text) => (aloud.textContent = text);

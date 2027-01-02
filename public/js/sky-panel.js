// The small panel where the visitor chooses the time of day and the weather

import { lightAt } from "./light.js";

const clock = (hour) => {
  const minutes = Math.round(hour * 60) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

export function openSkyPanel(time, weather) {
  const button = document.querySelector("#sky-button");
  const panel = document.querySelector("#sky");
  const slider = panel.querySelector("#hour");
  const shown = panel.querySelector("#hour-shown");
  const follow = panel.querySelector("#follow");

  // The slider shows the sky of every hour
  const colors = Array.from({ length: 25 }, (_, hour) => `rgb(${lightAt(Math.min(hour, 23.99)).middle.map(Math.round)}) ${(hour / 24) * 100}%`);
  slider.style.setProperty("--day", `linear-gradient(90deg, ${colors})`);

  const show = () => {
    const { hour } = time;
    slider.value = Math.round(hour * 60);
    slider.setAttribute("aria-valuetext", clock(hour));
    shown.textContent = clock(hour);
    follow.disabled = time.own;
    button.dataset.night = lightAt(hour).night > 0.5;
    const radio = panel.querySelector(`[name="weather"][value="${weather.chosen ? weather.kind : ""}"]`);
    if (!radio.checked) radio.checked = true;
  };
  slider.addEventListener("input", () => {
    time.choose(Number(slider.value) / 60);
    show();
  });
  follow.addEventListener("click", () => {
    time.choose(null);
    show();
    slider.focus(); // The button is switched off now
  });
  panel.addEventListener("change", ({ target }) => target.name === "weather" && weather.choose(target.value || null));
  setInterval(show, 10000);
  show();
}

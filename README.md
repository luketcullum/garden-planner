# My Garden

A kitchen garden planner that works offline once it is added to a tablet or phone's Home Screen.
Plain HTML, CSS and JavaScript, with no build step.

- `crops.js`: the growing guide and yearly garden jobs. Edit this to change crops or dates.
- `app.js`: the app itself.
- `sw.js`: offline support. Change `VERSION` whenever any file changes, or devices keep the old copy.

Plants and notes are saved only on the device. If weather is turned on, a rounded location
is sent from the device to [Open-Meteo](https://open-meteo.com/).

To try it on a computer: `python3 -m http.server`, then open <http://localhost:8000>.
r

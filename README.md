# Food Diet Fine Tuner

A mobile-first food tracker with one very quiet home screen.

## First app flow

- Add a personal library of foods during first setup, then use `Food list` when a new food needs to join it.
- Press the large green `I ate` button once for each food you eat; tapping a saved food immediately creates a track.
- Open `Food list` to add or delete the foods available in the `I ate` picker.
- Open `View food tracker` from the bottom to add foods, see timestamped food tracks, and view a weekly chart with foods stacked in weekday columns.
- Use the tracker calendar to tap a date and see that day’s food tracks.
- Delete an individual food log from the tracker when it should be cleared out.

The home screen keeps the green `I ate` button, add-food button, food-list button, and tracker button. After first setup, the only later keyboard moment is naming a new food.

## Storage

The app stores data in browser IndexedDB on the device. It does not impose an app-level history limit. Browser storage can still be cleared by device cleanup, browser settings, or uninstalling the site, so the Backup tools export and import the complete food, event, and day-note history as JSON.

## Run

Open `index.html` directly for a quick look, or serve this folder over HTTP to enable installable PWA and offline service worker behavior.

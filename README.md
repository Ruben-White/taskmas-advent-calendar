# taskmas-advent-calendar

A Taskmaster-inspired advent calendar for 2026.

## Run locally

Serve this folder with a static web server, then open its URL. For example:

```sh
npx http-server . -p 8080
```

Edit tasks in `data/tasks.json`. Run tests with `node --test`.

## Navigating and sharing

The calendar opens on the current day during December 1–24, 2026. Before
December it shows December 1; after December 24 it shows December 24.
Use the arrows or calendar to visit any day. Future letters show a placeholder
until their date.

Link to a specific day with `?date=DD-MM-YYYY`, for example
`http://localhost:8080/?date=12-12-2026`. The date must be between
December 1 and 24, 2026. A future link does not unlock its letter.

Open a letter to enable **Share**. The fixed message includes the task's date,
name and link, followed by a space for your contribution. The red **Share using
device** button uses the Web Share API (`navigator.share`) to open the system
share menu on supported browsers and devices, including Windows and Android.
It requires HTTPS or localhost; a plain HTTP LAN IP address cannot use system
sharing. If sharing is unavailable or fails, a message directs you to **Copy
message**, which copies the same text. Dismissing the system share menu does
not copy anything. Clipboard access uses a legacy copy fallback when needed;
if copying fails, the message is selected for manual copying.

## Debug date

Simulate the current date with `?debug=DD-MM-YYYY`, for example
`http://localhost:8080/?debug=31-12-2026`. Combine it with a task date to
test a particular day:

```
http://localhost:8080/?debug=10-12-2026&date=12-12-2026
```

In this example, December 12 shows a placeholder because the simulated date
is December 10. Remove `debug` and reload to use the real date. Debugging
changes the displayed availability only; it is not a security mechanism.

## Credits

Paper sounds are from Kenney's RPG Audio pack (CC0). Unofficial fan project;
not affiliated with or endorsed by Taskmaster.

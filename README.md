# taskmas-advent-calendar

A Taskmaster-inspired advent calendar for 2026.

## Run locally

Serve this folder with a static web server, then open its URL. For example:

```sh
npx http-server . -p 8080
```

Edit tasks in `data/tasks.json`. Run tests with `node --test`.
`data/tasks_ordered.json` is a separate copy of the reordered task list;
the website reads `data/tasks.json`, and changes are not synced automatically.

## Debug date

The debugger is hidden by default. Add `?debug=1` to the page URL
(for example, `http://localhost:8080/?debug=1`), then open **Calendar > Debug date**.
Enter a date as `DD/MM/YYYY`. Remove the query parameter and reload to hide
the debugger and return to the real date.

## Credits

Paper sounds are from Kenney's RPG Audio pack (CC0). Unofficial fan project;
not affiliated with or endorsed by Taskmaster.

# Cursor / agent notes

## Shell and paths

- Always use `cd` when you need to change directories (for example to run commands in a specific folder). Do not assume the working directory; `cd` explicitly when required.
- This frontend repo lives at `c:\Users\Xlythe\tomyam`. To work on the **API** or run PHP/backend commands, leave this repo with `cd` and go to:

  `C:\wamp64\www\tomyam-api`

  Example:

  ```text
  cd C:\wamp64\www\tomyam-api
  ```

Use `cd` to move out of the Tom Yam app repo whenever the task targets the API codebase.

## Frontend API URL (Vite)

Set `VITE_API_BASE_URL` in the app’s `.env` to match how Laravel is served:

- **WAMP (Apache):** `http://localhost/tomyam-api/public/api`
- **`php artisan serve`:** `http://127.0.0.1:8000/api`

After changing `.env`, restart `npm run dev` so Vite picks up the value.

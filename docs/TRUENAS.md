# Updating the Christmas app on TrueNAS

The app is a TrueNAS Custom App called `christmas-event` with three containers: frontend (port 3000), backend (port 8001) and its own MongoDB. It runs directly from this folder on the NAS:

- on the NAS: `/mnt/HighGarden/Web/christmas-event`
- from a Windows PC: `\\192.168.1.42\web\christmas-event`

An update means replacing files in `backend` and `frontend`, then restarting the app. **Never touch the `mongodb` folder**: it holds the registrations. The separate TrueNAS app called `mongodb` is not used by this app.

## 1. Back up

1. Admin dashboard → Settings → Export CSV.
2. TrueNAS → Datasets → the dataset with the `Web` folder → Create Snapshot.

## 2. Copy the new files

Copy these from the project into the same places on the NAS, replacing the old ones:

- `backend\server.py` and `backend\google_form.py`
- `frontend\src`
- `frontend\public`
- `frontend\tailwind.config.js`

The running app does not change until it is restarted.

## 3. Change the passwords

TrueNAS → Apps → `christmas-event` → Edit. Change `ADMIN_PASSWORD`, `JUDGE_PASSWORD`, `REGISTRATION_PASSWORD` and `JWT_SECRET`, then Save. Use a long random text for `JWT_SECRET`; everyone has to log in again.

A password in this file is applied the first time the backend starts with it. Later changes in Admin → Users are kept after a restart.

## 4. Restart

Stop the app, then Start it. The site is down for several minutes while the frontend is built. The NAS needs internet for this, because the app downloads its packages at every start. **Do not restart it during the event.**

## 5. Check

- `https://christmas.geebinar.in` shows your registrations and "Live" at the top right.
- `https://chi.geebinar.in/api/public/state` has no `mobile` or `incharge_name`.
- Admin, registration and judge can log in with the new passwords.
- Refresh every open TV and phone.

## On the event day

- **TV:** open the display, then use the buttons at the top right for full screen and sound. The browser needs that one click on the sound button each time the page is opened.
- **"Reconnecting…"** at the top right means the network dropped. It recovers by itself.
- **Judge:** "Not here – call next" swaps the team on stage with the next one. "Undo" brings back the last completed team.
- **Announcement:** Admin → Settings → Announcement shows a message on the TV straight away.

## Going back

Put the old `server.py`, `src`, `public` and `tailwind.config.js` back and restart the app. The phone number leak comes back with them.

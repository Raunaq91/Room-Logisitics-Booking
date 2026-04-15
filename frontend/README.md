# College Room Booking & Logistics Frontend

React (Vite) frontend skeleton for the college room booking and logistics management system.

## Tech stack

- React + Vite
- React Router
- Axios (for calling the existing Node/Express backend)

## Project structure (frontend)

- `src/main.jsx` – React entry, wraps `App` in `BrowserRouter`
- `src/App.jsx` – app shell + navigation
- `src/pages/LoginPage.jsx` – login form (to connect with `/auth/login`)
- `src/pages/DashboardPage.jsx` – placeholders for high level stats
- `src/pages/RoomsPage.jsx` – table using `Rooms` fields
- `src/pages/BookingsPage.jsx` – table using `Booking` + `Time Slots`
- `src/pages/ComplaintsPage.jsx` – table using `Complaint`
- `src/pages/MaintenancePage.jsx` – table using `Maintenance`
- `src/services/apiClient.js` – axios instance and REST endpoints

All pages currently use mock data and comments where you should plug in real backend APIs.

## Getting started

```bash
cd frontend
npm install
npm run dev
```

Then open the printed URL (default `http://localhost:5173`) in your browser.


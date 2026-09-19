# MyanChat (Handsome) မြန်ချက် 🖤💬

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE) 
[![Python](https://img.shields.io/badge/Python-3.10-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-v0.104-green.svg)](https://fastapi.tiangolo.com/)
[![WebSocket](https://img.shields.io/badge/WebSocket-Enabled-yellow.svg)](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)
[![Deploy Status](https://img.shields.io/badge/Render-Online-brightgreen.svg)](https://mini-chat-app-xtcw.onrender.com/)

**MyanChat (Handsome)** is a sleek, real-time web chat application built with FastAPI, WebSocket, and a responsive frontend. Chat with your friends instantly and enjoy a smooth, modern UI.

---

## 🌐 Demo & Try It Live

**Live Demo:** [MyanChat (Handsome) on Render](https://mini-chat-app-xtcw.onrender.com/)  

Click below to try it now:  

[![Try MyanChat (Handsome)](https://img.shields.io/badge/💬-Try+It+Live-blueviolet)](https://mini-chat-app-xtcw.onrender.com/)

---

## ✨ Features

- **Accounts** - sign up with just a username and password (no email). Passwords are stored as salted scrypt hashes, and names are unique case-insensitively (any language, Myanmar included)  
- **Guest mode** - chat without an account: pick a name (or get `Guest-1234`). Guests can read and chat but can't create rooms; their messages and presence are tagged "guest" so verified names stand out. A guest can't take a registered user's name and can later register the name they've been using  
- **Rooms** - a room list in the sidebar, create your own, each room has its own history, presence and typing  
- Real-time messaging via WebSocket, with the last 50 messages loaded on entry and missed ones fetched after a reconnect  
- Your messages on the right, others on the left, with avatars, timestamps, and grouping of consecutive messages  
- Live "online here" list, join/leave notices, "someone is typing…" indicator  
- Profile page (change password), privacy page and a 404 page  
- Dark mode, emoji picker, clickable links, "jump to latest" button  
- Unread count in the tab title plus an optional sound while the tab is in the background  
- Full-screen, mobile-friendly layout - the sidebar becomes a drawer on phones  
- Basic abuse protection: login lockout after repeated failures, guest-session and per-connection flood limits, room creation limit  

---

## 🛠 Technology Stack

| Layer       | Technology |
|------------|------------|
| Web        | React, Vite, React Router |
| Server     | Python, FastAPI |
| Real-time  | WebSocket |
| Database   | PostgreSQL (optional) |
| Deployment | Render.com |

---

## 📷 Screenshots

![Chat Screenshot](https://via.placeholder.com/800x400.png?text=MyanChat+Screenshot)  
*Screenshot of the chat interface*  

![Chat GIF](https://via.placeholder.com/800x400.gif?text=Chat+Demo+GIF)  
*GIF demo showing real-time chat interaction*

---

## 📦 Folder Structure

```
mini-chat-app/
├── server/                  # FastAPI backend
│   ├── app/
│   │   ├── main.py          # App wiring, /messages, WebSocket endpoint
│   │   ├── routes_auth.py   # /auth/register, /login, /me, /password
│   │   ├── routes_rooms.py  # /rooms (list, create)
│   │   ├── realtime.py      # Who is in which room, broadcasting
│   │   ├── security.py      # Password hashing, tokens, rate limiter
│   │   ├── deps.py          # DB session, current user, input validation
│   │   ├── database.py      # Engine + automatic schema migration
│   │   └── models.py        # User, Room, Message
│   ├── requirements.txt
│   └── Dockerfile
├── web/                     # React + Vite frontend
│   ├── src/
│   │   ├── pages/           # Landing, Auth, Chat, Profile, Privacy, NotFound
│   │   ├── components/      # Sidebar, MessageList, EmojiButton, ...
│   │   ├── hooks/           # useChatSocket, useRooms, useTheme, useNotifier
│   │   └── auth/            # AuthProvider, RequireAuth
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## ⚙ How It Works

1. **Accounts**: `POST /auth/register` and `/auth/login` return a signed token (JWT, 30 days). The web app keeps it in local storage and sends it as `Authorization: Bearer <token>`.
   **Guests**: `POST /auth/guest` (optional `username`) returns a 7-day guest token with no account behind it. Guest names are held in server memory while in use, and are rejected if they match a registered user.
2. **Rooms**: `GET /rooms` lists rooms with live online counts, `POST /rooms` creates one. A default room, `general` ("Everyone"), always exists.
3. **Live chat**: the browser connects to `wss://<server>/ws?token=<token>&room=<slug>`. The server takes the username from the token, so it can't be spoofed.
   - Client sends JSON events: `message` (`content`) and `typing`.
   - Server sends `message`, `system` (join/leave), `presence` (who's here), `typing`, `error`.
   - Close code `4401` = sign in again, `4404` = no such room.
4. **History**: `GET /messages?room=<slug>&limit=50[&after_id=N]` returns saved messages, oldest first.

---


## 🚀 Installation & Run

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/mini-chat-app.git
cd mini-chat-app
````

### 2. Server Setup

```bash
cd server
python -m venv venv
source venv/bin/activate  # Linux / Mac
venv\Scripts\activate     # Windows

pip install -r requirements.txt
```

**Environment variables** (put them in `server/.env` or export them):

```env
DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/mini_chat
SECRET_KEY=a-long-random-string     # signs login tokens - required in production
```

Behind a reverse proxy such as Render, also set `FORWARDED_ALLOW_IPS=*` so the server sees real client IPs (login lockout and guest limits are per IP); without it every visitor shares the proxy's address.

Without `SECRET_KEY` a random one is generated at start-up, so everyone is signed out on every restart (fine for local development). Generate one with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.

The database schema is created and upgraded automatically on start-up, including on an existing database from before accounts and rooms: old messages move into the default room, and an old username can be claimed by the first person to register it.

Run the server:

```bash
uvicorn app.main:app --reload
```

### 3. Web (React + Vite)

```bash
cd web
npm install
npm run dev      # http://localhost:5173
```

The server URL defaults to the Render deployment. To point at a local backend,
copy `.env.example` to `.env` and set:

```env
VITE_WS_URL=ws://localhost:8000/ws
```

`VITE_API_URL` (HTTP base for the REST endpoints) is derived from `VITE_WS_URL` unless set.

Production build: `npm run build` (output in `web/dist`).

---

## 💬 Usage

1. Create an account (or sign in) - just a username and password.
2. Pick a room in the sidebar, or press **+** to create one.
3. Type a message and press **Enter** (or the send button). Everyone in the room sees it instantly.
4. Use the sidebar to switch dark mode or sound alerts, open your profile, or log out.

---

## 🤝 Contributing

Contributions are welcome!

* Fork the repository
* Create a new branch (`git checkout -b feature-name`)
* Commit your changes (`git commit -m 'Add new feature'`)
* Push to the branch (`git push origin feature-name`)
* Open a Pull Request

---

## 📜 License

MIT License. Feel free to use, modify, and share.

---

Made with ❤️ by **[Your Name]**
A handsome chat app for everyone! 🎨




<!-- =============================================== -->
// To start the Mini-chat app

mini-chat\

docker-compose up --build

Web: http://localhost:3000
Server: http://localhost:8000
Database: internal (PostgreSQL container)

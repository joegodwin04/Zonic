# Zonic 🎬

### Watch Together. Connect Anywhere.

**Zonic** is a real-time social entertainment platform that brings people together through shared video experiences. Create rooms, invite friends, communicate, and enjoy watching content together — no matter where everyone is.

Built to make online watch parties feel more connected, interactive, and social.

---

## ✨ Features

### 🎥 Watch Together
- Create and join watch rooms.
- Share video content with other participants.
- Enjoy a shared watching experience.

### 👥 Real-Time Rooms
- Create private rooms and invite friends.
- View room participants and their presence.
- Experience real-time room interactions.

### 💬 Live Communication
- Real-time chat between room participants.
- Voice communication.
- Camera and microphone support.
- WebRTC-powered video communication.

### 📡 Screen Sharing
- Share your screen with other participants.
- Enable more interactive viewing and collaboration.

### 📁 Local Video Upload
- Upload and share local video files.
- Watch locally provided content together.

### 🎨 Modern User Interface
- Responsive interface built with React and Tailwind CSS.
- Discover and explore the platform.
- Interactive room experience with participant presence indicators.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Real-Time Communication | Socket.IO |
| Video & Audio | WebRTC |
| Language | TypeScript |
| Version Control | Git & GitHub |

---

## 📂 Project Structure

```text
Zonic/
├── client/                 # Frontend application
│   ├── src/
│   ├── public/
│   └── package.json
│
├── server/                 # Backend application
│   ├── src/
│   └── package.json
│
├── .gitignore
├── package.json
└── README.md
```

*Note: Adjust the directory names above if your actual project structure differs.*

---

## 🚀 Getting Started

Follow these instructions to run Zonic locally.

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/joegodwin04/Zonic.git
```

### 2. Navigate to the Project

```bash
cd Zonic
```

### 3. Install Dependencies

Install the dependencies for the frontend and backend:

```bash
cd client
npm install
```

Then:

```bash
cd ../server
npm install
```

### 4. Configure Environment Variables

Create the required `.env` files inside the frontend and backend directories.

Use the corresponding `.env.example` files as references, if available.

**Important:** Never commit your actual environment variables, API keys, or secrets to GitHub.

### 5. Run the Application

Start the backend:

```bash
cd server
npm run dev
```

Open another terminal and start the frontend:

```bash
cd client
npm run dev
```

Open the local URL displayed by Vite in your browser.

*The commands above assume your project uses these directory names and npm scripts. Check your package.json files if your scripts differ.*

---

## 🗺️ Roadmap

Some areas for future development:

- [ ] Improve room discovery and navigation.
- [ ] Enhance synchronized playback.
- [ ] Improve video and audio communication.
- [ ] Add more media provider integrations.
- [ ] Improve mobile responsiveness.
- [ ] Enhance room customization and privacy controls.

---

## 🤝 Contributing

Contributions, ideas, and suggestions are welcome!

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Commit your changes.
5. Open a Pull Request.

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Joe Godwin**

- GitHub: [@joegodwin04](https://github.com/joegodwin04)
- Project Repository: [Zonic](https://github.com/joegodwin04/Zonic)

---

<p align="center">
  <strong>Made with ❤️ to bring people closer, one watch party at a time.</strong>
</p>

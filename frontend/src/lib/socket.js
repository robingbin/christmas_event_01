import { io } from "socket.io-client";

// undefined = same address as the page
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || undefined;

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(BACKEND_URL, {
      path: "/api/socketio",
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

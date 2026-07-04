import { io } from "socket.io-client";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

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

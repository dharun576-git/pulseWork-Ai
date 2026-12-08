import { io } from "socket.io-client";
import api from "./api.js";

const createSocket = (token) => io(new URL(api.defaults.baseURL).origin, {
  autoConnect: false,
  auth: { token },
  transports: ["websocket", "polling"],
});

export default createSocket;
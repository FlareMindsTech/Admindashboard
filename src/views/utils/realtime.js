import { io } from "socket.io-client";
import { SERVER_BASE_URL } from "./axiosInstance";

/**
 * One live connection for the whole dashboard.
 * Events: "admin:notification", "admin:notifications:sync", "order:changed", "connect", "disconnect".
 */
let socket = null;

const readToken = () => {
  try {
    return (
      localStorage.getItem("adminToken") ||
      sessionStorage.getItem("adminToken") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("token") ||
      null
    );
  } catch {
    return null;
  }
};

const getSocket = () => {
  if (socket) return socket;
  socket = io(SERVER_BASE_URL, {
    // Asked again on every connection, so a new login is picked up
    auth: (send) => send({ token: readToken() }),
    reconnectionDelay: 2000,
    reconnectionDelayMax: 60000,
    randomizationFactor: 0.7,
  });
  socket.on("disconnect", (reason) => {
    // Sent when the login or its permissions changed; the library does not retry that by itself
    if (reason === "io server disconnect") setTimeout(() => socket?.connect(), 2000);
  });
  return socket;
};

/** Listen to a live event. Returns a function that stops listening. */
export const onLive = (event, listener) => {
  const live = getSocket();
  live.on(event, listener);
  return () => live.off(event, listener);
};

/** Close the connection when the dashboard is left, so the next login starts a new one. */
export const closeLive = () => {
  socket?.disconnect();
  socket = null;
};

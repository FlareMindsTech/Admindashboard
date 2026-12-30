import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  SERVER_BASE_URL,
  deleteAdminNotification,
  getAdminNotificationPreferences,
  getAdminNotifications,
  getAdminUnreadNotificationCount,
  markAllAdminNotificationsAsRead,
  markAdminNotificationAsRead,
  updateAdminNotificationPreferences,
} from "./axiosInstance";

const DEFAULT_PREFS = {
  soundEnabled: false,
  categories: {
    newOrders: true,
    paymentFailures: true,
    refunds: true,
    lowStock: true,
    outOfStock: true,
    shippingErrors: true,
    customerRegistration: true,
    systemAlerts: true,
  },
  lockedCategories: ["systemAlerts"],
  lowStockThreshold: 5,
  canEditThreshold: false,
};

const NotificationContext = createContext({
  notifications: [],
  unreadCount: 0,
  loading: false,
  preferences: DEFAULT_PREFS,
  streamConnected: false,
  refreshRecent: async () => {},
  refreshUnreadCount: async () => {},
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  removeNotification: async () => {},
  updatePreferences: async () => {},
  playSoundChime: () => {},
});

export const useNotifications = () => useContext(NotificationContext);

const getAdminAuthToken = () => {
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

export const playGentleChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration + 0.02);
    };

    playTone(587.33, 0, 0.14); // D5
    playTone(880, 0.11, 0.22); // A5
    setTimeout(() => ctx.close().catch(() => {}), 500);
  } catch {
    // Respect browser autoplay / AudioContext restrictions silently
  }
};

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [preferences, setPreferences] = useState(DEFAULT_PREFS);
  const [streamConnected, setStreamConnected] = useState(false);

  const soundEnabledRef = useRef(false);
  useEffect(() => {
    soundEnabledRef.current = Boolean(preferences?.soundEnabled);
  }, [preferences?.soundEnabled]);

  const refreshUnreadCount = useCallback(async () => {
    if (!getAdminAuthToken()) return;
    try {
      const res = await getAdminUnreadNotificationCount();
      if (typeof res?.unreadCount === "number") {
        setUnreadCount(res.unreadCount);
      }
    } catch {
      // Non-fatal background refresh error
    }
  }, []);

  const refreshRecent = useCallback(async () => {
    if (!getAdminAuthToken()) return;
    setLoading(true);
    try {
      const res = await getAdminNotifications({ page: 1, limit: 15, filter: "all" });
      if (Array.isArray(res?.notifications)) {
        setNotifications(res.notifications);
      }
      if (typeof res?.unreadCount === "number") {
        setUnreadCount(res.unreadCount);
      }
    } catch {
      // Non-fatal error handled silently so header stays usable
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshPreferences = useCallback(async () => {
    if (!getAdminAuthToken()) return;
    try {
      const res = await getAdminNotificationPreferences();
      if (res?.data) {
        setPreferences((prev) => ({ ...prev, ...res.data }));
      }
    } catch {
      // Keep default preferences cleanly
    }
  }, []);

  useEffect(() => {
    if (!getAdminAuthToken()) return;
    refreshRecent();
    refreshPreferences();
  }, [refreshRecent, refreshPreferences]);

  // Authenticated SSE real-time stream (`admin:notification`) with clean fallback polling
  useEffect(() => {
    let active = true;
    let abortCtrl = null;
    let reconnectTimer = null;

    const connectStream = async () => {
      const token = getAdminAuthToken();
      if (!token || !active || typeof fetch !== "function") return;

      abortCtrl = new AbortController();
      try {
        const res = await fetch(`${SERVER_BASE_URL}/api/admin/notifications/stream`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            token,
          },
          signal: abortCtrl.signal,
        });

        if (!res.ok || !res.body) {
          throw new Error(`Stream unavailable (${res.status})`);
        }

        if (!active) return;
        setStreamConnected(true);

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (active) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const blocks = buffer.split("\n\n");
          buffer = blocks.pop() || "";

          for (const block of blocks) {
            const lines = block.split("\n");
            let eventName = "message";
            const dataLines = [];
            for (const line of lines) {
              if (line.startsWith(":")) continue;
              if (line.startsWith("event:")) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith("data:")) {
                dataLines.push(line.slice(5).trim());
              }
            }
            if (dataLines.length === 0) continue;

            try {
              const payload = JSON.parse(dataLines.join("\n"));
              if (eventName === "connected" && typeof payload?.unreadCount === "number") {
                setUnreadCount(payload.unreadCount);
              } else if (eventName === "admin:notification" && payload?.notification) {
                const incoming = payload.notification;
                setNotifications((prev) => {
                  if (prev.some((n) => String(n._id) === String(incoming._id))) return prev;
                  return [incoming, ...prev].slice(0, 15);
                });
                setUnreadCount((c) => c + 1);
                if (soundEnabledRef.current) {
                  playGentleChime();
                }
              } else if (eventName === "admin:notifications:sync") {
                if (typeof payload?.unreadCount === "number") {
                  setUnreadCount(payload.unreadCount);
                }
                if (payload?.action === "read" && payload?.notificationId) {
                  setNotifications((prev) =>
                    prev.map((n) =>
                      String(n._id) === String(payload.notificationId)
                        ? { ...n, isRead: true, readAt: new Date().toISOString() }
                        : n
                    )
                  );
                } else if (payload?.action === "read-all") {
                  setNotifications((prev) =>
                    prev.map((n) => ({ ...n, isRead: true, readAt: n.readAt || new Date().toISOString() }))
                  );
                } else if (payload?.action === "delete" && payload?.notificationId) {
                  setNotifications((prev) =>
                    prev.filter((n) => String(n._id) !== String(payload.notificationId))
                  );
                }
              }
            } catch {
              // Ignore malformed SSE event payload
            }
          }
        }
      } catch {
        // Fallback polling continues seamlessly
      } finally {
        if (active) {
          setStreamConnected(false);
          reconnectTimer = setTimeout(connectStream, 15000);
        }
      }
    };

    connectStream();

    const pollInterval = setInterval(() => {
      if (document.visibilityState !== "hidden") {
        refreshUnreadCount();
      }
    }, 20000);

    const onFocus = () => {
      refreshRecent();
    };
    window.addEventListener("focus", onFocus);

    return () => {
      active = false;
      if (abortCtrl) abortCtrl.abort();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(pollInterval);
      window.removeEventListener("focus", onFocus);
    };
  }, [refreshRecent, refreshUnreadCount]);

  const markAsRead = useCallback(async (notificationOrId) => {
    const id = typeof notificationOrId === "string" ? notificationOrId : notificationOrId?._id;
    if (!id) return null;

    let wasUnread = false;
    setNotifications((prev) =>
      prev.map((n) => {
        if (String(n._id) === String(id)) {
          wasUnread = !n.isRead;
          return { ...n, isRead: true, readAt: n.readAt || new Date().toISOString() };
        }
        return n;
      })
    );
    if (wasUnread) {
      setUnreadCount((c) => Math.max(0, c - 1));
    }

    try {
      const res = await markAdminNotificationAsRead(id);
      if (typeof res?.unreadCount === "number") {
        setUnreadCount(res.unreadCount);
      }
      return res;
    } catch {
      refreshRecent();
      return null;
    }
  }, [refreshRecent]);

  const markAllAsRead = useCallback(async (filter = "all") => {
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isRead: true, readAt: n.readAt || new Date().toISOString() }))
    );
    if (filter === "all") setUnreadCount(0);

    try {
      const res = await markAllAdminNotificationsAsRead(filter);
      if (typeof res?.unreadCount === "number") {
        setUnreadCount(res.unreadCount);
      }
      return res;
    } catch (err) {
      refreshRecent();
      throw err;
    }
  }, [refreshRecent]);

  const removeNotification = useCallback(async (id) => {
    if (!id) return null;
    let wasUnread = false;
    setNotifications((prev) =>
      prev.filter((n) => {
        if (String(n._id) === String(id)) {
          wasUnread = !n.isRead;
          return false;
        }
        return true;
      })
    );
    if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));

    try {
      const res = await deleteAdminNotification(id);
      if (typeof res?.unreadCount === "number") {
        setUnreadCount(res.unreadCount);
      }
      return res;
    } catch (err) {
      refreshRecent();
      throw err;
    }
  }, [refreshRecent]);

  const updatePreferences = useCallback(async (payload) => {
    const res = await updateAdminNotificationPreferences(payload);
    if (res?.data) {
      setPreferences((prev) => ({ ...prev, ...res.data }));
    }
    return res;
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        preferences,
        streamConnected,
        refreshRecent,
        refreshUnreadCount,
        refreshPreferences,
        markAsRead,
        markAllAsRead,
        removeNotification,
        updatePreferences,
        playSoundChime: playGentleChime,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

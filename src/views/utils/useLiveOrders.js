import { useEffect, useRef } from "react";
import { onLive } from "./realtime";

const QUIET_MS = 1500;

/** Calls reload after an order changed, and after a lost connection came back. Several changes at once count as one. */
export default function useLiveOrders(reload) {
  const latest = useRef(reload);
  latest.current = reload;

  useEffect(() => {
    let timer = null;
    let connectedBefore = false;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => latest.current(), QUIET_MS);
    };
    const stops = [
      onLive("order:changed", soon),
      onLive("disconnect", () => {
        connectedBefore = true;
      }),
      onLive("connect", () => {
        if (connectedBefore) soon();
      }),
    ];
    return () => {
      clearTimeout(timer);
      stops.forEach((stop) => stop());
    };
  }, []);
}

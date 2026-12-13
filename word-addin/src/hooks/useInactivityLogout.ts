
import { useCallback, useEffect, useRef, useState } from "react";

interface UseInactivityLogoutOptions {
  enabled: boolean;
  onLogout: () => void | Promise<void>;
  timeout?: number;
  warningDuration?: number;
}

interface UseInactivityLogoutReturn {
  showWarning: boolean;
  countdown: number;
  resetTimer: () => void;
  stayLoggedIn: () => void;
}

const DEFAULT_TIMEOUT = 15 * 60 * 1000;
const DEFAULT_WARNING_DURATION = 60;

export function useInactivityLogout({
  enabled,
  onLogout,
  timeout = DEFAULT_TIMEOUT,
  warningDuration = DEFAULT_WARNING_DURATION,
}: UseInactivityLogoutOptions): UseInactivityLogoutReturn {
  const [showWarning, setShowWarning] = useState(false);
  const [countdown, setCountdown] = useState(warningDuration);

  const resetActivityRef = useRef<() => void>(() => {});

  const resetTimer = useCallback(() => {
    resetActivityRef.current();
  }, []);

  const stayLoggedIn = useCallback(() => {
    resetTimer();
  }, [resetTimer]);

  useEffect(() => {
    if (!enabled) {
      resetActivityRef.current = () => {};
      setShowWarning(false);
      setCountdown(warningDuration);
      return;
    }

    let warningTimer: ReturnType<typeof setTimeout>;
    let logoutTimer: ReturnType<typeof setTimeout>;
    let countdownTimer: ReturnType<typeof setInterval>;

    const clearTimers = () => {
      clearTimeout(warningTimer);
      clearTimeout(logoutTimer);
      clearInterval(countdownTimer);
    };

    const handleActivity = () => {
      clearTimers();

      setShowWarning(false);
      setCountdown(warningDuration);

      warningTimer = setTimeout(() => {
        setShowWarning(true);
        setCountdown(warningDuration);

        let remaining = warningDuration;

        countdownTimer = setInterval(() => {
          remaining -= 1;
          setCountdown(Math.max(remaining, 0));
        }, 1000);

        logoutTimer = setTimeout(() => {
          void onLogout();
        }, warningDuration * 1000);

      }, Math.max(0, timeout - warningDuration * 1000));
    };

    resetActivityRef.current = handleActivity;

    const activityEvents = [
      "pointerdown",
      "keydown",
      "mousemove",
      "touchstart",
      "scroll",
    ] as const;

    activityEvents.forEach((event) => {
      window.addEventListener(event, handleActivity, {
        passive: true,
      });
    });

    handleActivity();

    return () => {
      clearTimers();

      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });

      resetActivityRef.current = () => {};
    };
  }, [enabled, timeout, warningDuration, onLogout]);

  return {
    showWarning,
    countdown,
    resetTimer,
    stayLoggedIn,
  };
}

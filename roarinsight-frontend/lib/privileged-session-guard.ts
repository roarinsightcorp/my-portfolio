"use client";

import { useEffect, useState } from "react";
import { customerRequest } from "@/lib/customer-api";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const ROLE_IDLE_TIMEOUTS: Record<string, number> = {
  SUPER_ADMIN: 15 * MINUTE,
  ADMIN: 30 * MINUTE,
  MANAGER: HOUR,
  SUPPORT: 4 * HOUR,
  MODERATOR: 4 * HOUR,
  INSTRUCTOR: 4 * HOUR,
  AUTHOR: 4 * HOUR,
};

export function useRequiredRoleSession(requiredRoles: string[]) {
  const [state, setState] = useState<{ status: "checking" | "allowed" | "denied"; roles: string[] }>({ status: "checking", roles: [] });
  const roleKey = requiredRoles.join("|");

  useEffect(() => {
    let active = true;
    customerRequest<{ user: { roles?: string[] } | null }>("session")
      .then(({ user }) => {
        if (!active) return;
        const roles = user?.roles ?? [];
        if (roles.includes("SUPER_ADMIN") || roles.includes("ADMIN") || requiredRoles.some((role) => roles.includes(role))) {
          setState({ status: "allowed", roles });
        } else if (user) {
          window.location.replace("/account");
          setState({ status: "denied", roles });
        } else {
          window.location.replace("/login");
          setState({ status: "denied", roles });
        }
      })
      .catch(() => {
        if (active) {
          window.location.replace("/login");
          setState({ status: "denied", roles: [] });
        }
      });
    return () => { active = false; };
  // `roleKey` is the stable representation of this static route's required roles.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleKey]);

  return state;
}

export function usePrivilegedSessionGuard(
  roles: string[],
  options: { endpoint: "/api/admin/logout" | "/api/auth/logout" },
) {
  const roleKey = roles.join("|");

  useEffect(() => {
    const idleTimeout = roles.reduce(
      (shortest, role) => Math.min(shortest, ROLE_IDLE_TIMEOUTS[role] ?? Number.POSITIVE_INFINITY),
      Number.POSITIVE_INFINITY,
    );
    if (!Number.isFinite(idleTimeout)) return;

    let timer: ReturnType<typeof setTimeout>;
    let expiring = false;
    const expire = () => {
      if (expiring) return;
      expiring = true;
      void fetch(options.endpoint, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      }).catch(() => undefined).finally(() => {
        if (options.endpoint === "/api/admin/logout") window.location.reload();
        else window.location.assign("/login");
      });
    };
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(expire, idleTimeout);
    };
    const activityEvents: Array<keyof WindowEventMap> = [
      "pointerdown", "keydown", "touchstart", "click",
    ];
    for (const eventName of activityEvents) {
      window.addEventListener(eventName, resetTimer, { passive: true });
    }
    resetTimer();

    return () => {
      clearTimeout(timer);
      for (const eventName of activityEvents) {
        window.removeEventListener(eventName, resetTimer);
      }
    };
  // Keep the timer stable as role membership changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleKey, options.endpoint]);
}

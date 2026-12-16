"use client";

import { useEffect, useState } from "react";
import type { User } from "../types";
import { errorText } from "../utils";
import { getAdminUsers } from "../services/admin-service";

export function useAdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const all = await getAdminUsers(controller.signal);

        if (!controller.signal.aborted) {
          setUsers(all);
          setLoadError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(errorText(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [revision]);

  function refresh() {
    setLoading(true);
    setLoadError("");
    setRevision(value => value + 1);
  }

  return { users, loading, loadError, refresh };
}
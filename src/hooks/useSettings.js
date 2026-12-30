import { useEffect, useState } from "react";
import api from "../services/api.js";

let cachedPromise = null;
let cachedData = null;

const fetchSettings = () => {
  if (cachedData) return Promise.resolve(cachedData);
  if (!cachedPromise) {
    cachedPromise = api.get("/settings").then((r) => {
      cachedData = r.data;
      return cachedData;
    }).catch((e) => {
      cachedPromise = null;
      throw e;
    });
  }
  return cachedPromise;
};

export const useSettings = () => {
  const [settings, setSettings] = useState(cachedData);
  const [loading, setLoading] = useState(!cachedData);
  useEffect(() => {
    let active = true;
    fetchSettings()
      .then((data) => { if (active) { setSettings(data); setLoading(false); } })
      .catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return { settings, loading };
};
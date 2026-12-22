const KEY = "physiomirror-sessions";

export function getSessions() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

export function saveSession(session) {
  const record = { ...session, date: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify([...getSessions(), record]));
}

export function clearSessions() {
  localStorage.removeItem(KEY);
}

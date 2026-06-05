const localKey = 'moodbox.messages';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const tableName = import.meta.env.VITE_SUPABASE_TABLE || 'messages';

export const storageMode = supabaseUrl && supabaseAnonKey ? 'supabase' : 'local';

function createLocalMessage(message) {
  return {
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    ...message,
  };
}

function readLocalMessages() {
  const rawValue = window.localStorage.getItem(localKey);
  return rawValue ? JSON.parse(rawValue) : [];
}

function writeLocalMessages(messages) {
  window.localStorage.setItem(localKey, JSON.stringify(messages));
}

async function supabaseRequest(path, options = {}) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`Supabase request failed: ${response.status}`);
  }

  return response.json();
}

export async function getMessages() {
  if (storageMode === 'supabase') {
    return supabaseRequest(`${tableName}?select=*&order=created_at.desc&limit=50`);
  }

  return readLocalMessages();
}

export async function addMessage(message) {
  if (storageMode === 'supabase') {
    const [savedMessage] = await supabaseRequest(tableName, {
      method: 'POST',
      headers: {
        Prefer: 'return=representation',
      },
      body: JSON.stringify(message),
    });

    return savedMessage;
  }

  const savedMessage = createLocalMessage(message);
  const nextMessages = [savedMessage, ...readLocalMessages()].slice(0, 50);
  writeLocalMessages(nextMessages);
  return savedMessage;
}

export function clearLocalMessages() {
  window.localStorage.removeItem(localKey);
}

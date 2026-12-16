import { list } from "@vercel/blob";
import { redis } from "../_matsuru-redis.js";
import { truncateText } from "./_text.js";

const PREFIX = "line-ai";
const USER_PREFIX = `${PREFIX}/users/`;
const CONVERSATION_PREFIX = `${PREFIX}/conversations/`;
const LINK_SESSION_PREFIX = `${PREFIX}/link-sessions/`;
const ALLOWED_DIAGNOSIS_SOURCES = new Set(["16school", "16night", "16stan", "16love", "16renai", "meeco"]);
const MAX_DIAGNOSIS_HISTORY = 5;

const memoryStore = globalThis.__mobbyLineAiMemoryStore || new Map();
globalThis.__mobbyLineAiMemoryStore = memoryStore;

export function hasPrivateStore() {
  return Boolean(process.env.MATSURU_REDIS_REST_URL?.startsWith("https://") && process.env.MATSURU_REDIS_REST_TOKEN);
}

const local = () => !process.env.VERCEL_ENV || process.env.VERCEL_ENV === "development";
const recordKey = path => "mobby:private:v1:" + path;

export async function readJson(pathname) {
  if (local()) return structuredClone(memoryStore.get(pathname) ?? null);
  const raw = await redis("GET", recordKey(pathname));
  if (raw) return JSON.parse(raw);

  // Legacy records are read-only. Never fetch or revive old link tickets.
  if (pathname.startsWith(LINK_SESSION_PREFIX) || !process.env.BLOB_READ_WRITE_TOKEN) return null;
  const page = await list({ prefix: pathname, limit: 10 });
  const blob = page.blobs.find(item => item.pathname === pathname);
  if (!blob) return null;
  const response = await fetch(blob.url, { cache: "no-store" });
  if (!response.ok) throw Error("Legacy LINE record unavailable");
  return response.json();
}

export async function writeJson(pathname, data) {
  const payload = {...data, updatedAt:new Date().toISOString()};
  if (local()) {
    memoryStore.set(pathname, structuredClone(payload));
    return { ok:true, storage:"memory" };
  }
  const expiry = pathname.startsWith(LINK_SESSION_PREFIX) ? ["EX",1800] : [];
  if (await redis("SET",recordKey(pathname),JSON.stringify(payload),...expiry) !== "OK") {
    throw Error("Private LINE storage unavailable");
  }
  return { ok:true, storage:"redis" };
}

// Consume the ticket and persist the result together even if LINE retries.
const consume = `
if redis.call('GET',KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('SET',KEYS[2],ARGV[2])
redis.call('SET',KEYS[1],ARGV[3],'EX',300)
return 1`;

export async function commitLink(sessionId, session, userKey, user, linkedAt) {
  const path = linkSessionPath(sessionId);
  const used = {consumedAt:linkedAt};
  if (local()) {
    if (memoryStore.get(path)?.consumedAt) return false;
    memoryStore.set(path,used);
    await saveUser(userKey,user);
    return true;
  }
  return (await redis("EVAL",consume,2,recordKey(path),recordKey(userPath(userKey)),
    JSON.stringify(session), JSON.stringify({...user,updatedAt:linkedAt}), JSON.stringify(used))) === 1;
}

export function userPath(userKey) {
  return `${USER_PREFIX}${userKey}.json`;
}

export function conversationPath(userKey) {
  return `${CONVERSATION_PREFIX}${userKey}.json`;
}

export function linkSessionPath(sessionId) {
  return `${LINK_SESSION_PREFIX}${sessionId}.json`;
}

function cleanString(value, maxLength) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function cleanPath(value) {
  const path = cleanString(value, 160);
  if (!path || !path.startsWith("/")) return "";
  return path.replace(/[?#].*$/, "");
}

function cleanDetailSections(value) {
  if (!Array.isArray(value)) return [];

  return value
    .map((section) => {
      if (!section || typeof section !== "object" || Array.isArray(section)) return null;
      const title = cleanString(section.title, 80);
      const body = cleanString(section.body, 500);
      if (!title || !body) return null;
      return { title, body };
    })
    .filter(Boolean)
    .slice(0, 8);
}

export function isSupportedDiagnosisSource(source) {
  return ALLOWED_DIAGNOSIS_SOURCES.has(String(source || "").trim());
}

export function sanitizeDiagnosisPayload(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;

  const source = cleanString(input.source, 40);
  const resultName = cleanString(input.resultName, 120);
  if (!isSupportedDiagnosisSource(source) || !resultName) return null;

  const traits = Array.isArray(input.traits)
    ? input.traits.map((trait) => cleanString(trait, 120)).filter(Boolean).slice(0, 8)
    : [];
  const detailSections = cleanDetailSections(input.detailSections);

  return {
    source,
    sourceLabel: cleanString(input.sourceLabel, 120),
    resultId: cleanString(input.resultId, 80),
    resultName,
    resultSummary: cleanString(input.resultSummary, 500),
    traits,
    detailSections,
    pagePath: cleanPath(input.pagePath)
  };
}

export async function loadUser(userKey) {
  return readJson(userPath(userKey));
}

export async function saveUser(userKey, data) {
  return writeJson(userPath(userKey), data);
}

export async function loadLinkSession(sessionId) {
  return readJson(linkSessionPath(sessionId));
}

export async function saveLinkSession(sessionId, data) {
  return writeJson(linkSessionPath(sessionId), data);
}

export async function loadConversation(userKey) {
  return readJson(conversationPath(userKey));
}

export async function saveConversation(userKey, data) {
  return writeJson(conversationPath(userKey), data);
}

export function appendConversationMessage(conversation, role, text) {
  const messages = Array.isArray(conversation?.messages) ? conversation.messages : [];
  return {
    ...conversation,
    messages: [
      ...messages,
      { role, text: truncateText(text, 500), at: new Date().toISOString() }
    ].slice(-12)
  };
}

export function mergePersonalDiagnosisResult(user, diagnosis, options = {}) {
  const linkedAt = options.linkedAt || new Date().toISOString();
  const sanitized = sanitizeDiagnosisPayload(diagnosis);
  if (!sanitized) return user || null;

  const base = user && typeof user === "object"
    ? { ...user }
    : {
      version: 1,
      userKey: options.userKey || "",
      source: "line",
      sourceLabel: "LINE直接",
      registeredAt: linkedAt,
      lastMessageAt: "",
      messageCountDate: "",
      messageCountToday: 0
    };

  if (!base.userKey && options.userKey) {
    base.userKey = options.userKey;
  }
  if (!base.registeredAt) {
    base.registeredAt = linkedAt;
  }

  const historyItem = {
    source: sanitized.source,
    sourceLabel: sanitized.sourceLabel,
    resultId: sanitized.resultId,
    resultName: sanitized.resultName,
    resultSummary: sanitized.resultSummary,
    traits: sanitized.traits,
    detailSections: sanitized.detailSections,
    linkedAt
  };
  const existingHistory = Array.isArray(base.diagnosisHistory) ? base.diagnosisHistory : [];
  const diagnosisHistory = [
    historyItem,
    ...existingHistory.filter((item) => {
      return !(
        item?.source === historyItem.source &&
        item?.resultId === historyItem.resultId &&
        item?.resultName === historyItem.resultName
      );
    })
  ].slice(0, MAX_DIAGNOSIS_HISTORY);

  return {
    ...base,
    source: sanitized.source,
    sourceLabel: sanitized.sourceLabel,
    resultId: sanitized.resultId,
    resultName: sanitized.resultName,
    resultSummary: sanitized.resultSummary,
    traits: sanitized.traits,
    detailSections: sanitized.detailSections,
    personalResultLinked: true,
    linkedAt,
    diagnosisHistory
  };
}

const TOKEN_KEY = "auth_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Empty in local development (Vite forwards /api to Django). On the live site it holds the backend address.
const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const MEDIA_KEYS = new Set(["avatar", "image", "attachment"]);

// Photos and files come back as "/media/...". Point them at the backend when it lives elsewhere.
function fixMedia(v) {
  if (!API_BASE) return v;
  if (Array.isArray(v)) return v.map(fixMedia);
  if (v && typeof v === "object") {
    const out = {};
    for (const k of Object.keys(v)) {
      out[k] = MEDIA_KEYS.has(k) && typeof v[k] === "string" && v[k].startsWith("/media/")
        ? API_BASE + v[k]
        : fixMedia(v[k]);
    }
    return out;
  }
  return v;
}

function firstError(data) {
  for (const v of Object.values(data || {})) {
    const m = Array.isArray(v) ? v[0] : v;
    if (typeof m === "string") return m;
  }
  return "";
}

async function request(path, { method = "GET", body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Token ${token}`;

  let payload;
  if (body instanceof FormData) {
    payload = body; // the browser sets the multipart header itself
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${API_BASE}/api${path}`, { method, headers, body: payload });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || firstError(data) || "Something went wrong.");
  return fixMedia(data);
}
export const login = (username, password) =>
  request("/auth/login/", { method: "POST", body: { username, password } });
export const logout = () => request("/auth/logout/", { method: "POST" });
export const getMe = () => request("/auth/me/");

export const getTasks = (params = {}) =>
  request(`/tasks/?${new URLSearchParams(params)}`);
export const createTask = (data) =>
  request("/tasks/", { method: "POST", body: data });
export const updateTask = (id, changes) =>
  request(`/tasks/${id}/`, { method: "PATCH", body: changes });
export const deleteTask = (id) => request(`/tasks/${id}/`, { method: "DELETE" });

export const getCustomers = () => request("/crm/customers/");
export const createCustomer = (data) =>
  request("/crm/customers/", { method: "POST", body: data });
export const deleteCustomer = (id) =>
  request(`/crm/customers/${id}/`, { method: "DELETE" });

export const getOpportunities = () => request("/crm/opportunities/");
export const createOpportunity = (data) =>
  request("/crm/opportunities/", { method: "POST", body: data });
export const updateOpportunity = (id, changes) =>
  request(`/crm/opportunities/${id}/`, { method: "PATCH", body: changes });
export const deleteOpportunity = (id) =>
  request(`/crm/opportunities/${id}/`, { method: "DELETE" });

export const getStats = () => request("/dashboard/stats/");

export const getActivities = (oppId) => request(`/crm/activities/?opportunity=${oppId}`);
export const createActivity = (data) =>
  request("/crm/activities/", { method: "POST", body: data });
export const updateActivity = (id, changes) =>
  request(`/crm/activities/${id}/`, { method: "PATCH", body: changes });
export const deleteActivity = (id) =>
  request(`/crm/activities/${id}/`, { method: "DELETE" });



export const askAssistant = (messages, lang) =>
  request("/assistant/chat/", { method: "POST", body: { messages, lang } });
export const getAssistantStatus = () => request("/assistant/status/");
export const sendChat = (message, conversationId, lang) =>
  request("/assistant/chat/", {
    method: "POST",
    body: { message, conversation_id: conversationId, lang },
  });
export const getConversations = () => request("/assistant/conversations/");
export const getConversation = (id) => request(`/assistant/conversations/${id}/`);
export const deleteConversation = (id) =>
  request(`/assistant/conversations/${id}/`, { method: "DELETE" });

export const getAdsStatus = () => request("/ads/status/");
export const getAdsSummary = (days) => request(`/ads/summary/?days=${days}`);
export const syncAds = (days) =>
  request("/ads/sync/", { method: "POST", body: { days } });

// ---------- social ----------
const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v)).toString();

export const register = (kind, name, email, password) =>
  request("/social/register/", { method: "POST", body: { kind, name, email, password } });
export const getMyProfile = () => request("/social/me/profile/");
export const updateMyProfile = (formData) =>
  request("/social/me/profile/", { method: "PATCH", body: formData });
export const searchProfiles = (q, kind) => request(`/social/profiles/?${qs({ q, kind })}`);
export const getProfile = (id) => request(`/social/profiles/${id}/`);
export const followUser = (id) => request(`/social/profiles/${id}/follow/`, { method: "POST" });
export const unfollowUser = (id) => request(`/social/profiles/${id}/follow/`, { method: "DELETE" });

export const getPosts = (params = {}) => request(`/social/posts/?${qs(params)}`);
export const createPost = (formData) => request("/social/posts/", { method: "POST", body: formData });
export const deletePost = (id) => request(`/social/posts/${id}/`, { method: "DELETE" });
export const togglePost = (id, what, on) =>
  request(`/social/posts/${id}/${what}/`, { method: on ? "POST" : "DELETE" });
export const getComments = (id) => request(`/social/posts/${id}/comments/`);
export const addComment = (id, body, parent) =>
  request(`/social/posts/${id}/comments/`, { method: "POST", body: { body, parent } });
export const deleteComment = (id) => request(`/social/comments/${id}/`, { method: "DELETE" });

export const getNotifications = (countOnly = false) =>
  request(`/social/notifications/${countOnly ? "?count=1" : ""}`);
export const markNotificationsRead = () =>
  request("/social/notifications/read/", { method: "POST" });
export const changePassword = (current, next) =>
  request("/auth/password/", { method: "POST", body: { current, new: next } });
// ---------- chat ----------
export const getChats = () => request("/social/messages/");
export const getChatUnread = () => request("/social/messages/unread/");
export const getChatThread = (id, after) =>
  request(`/social/messages/with/${id}/${after !== undefined ? `?after=${after}` : ""}`);
export const sendChatMessage = (id, formData) =>
  request(`/social/messages/with/${id}/send/`, { method: "POST", body: formData });
export const markChatRead = (id) =>
  request(`/social/messages/with/${id}/read/`, { method: "POST" });
export const deleteChatMessage = (id) => request(`/social/messages/${id}/`, { method: "DELETE" });
export const getBlocks = () => request("/social/blocks/");
export const blockUser = (id) => request(`/social/profiles/${id}/block/`, { method: "POST" });
export const unblockUser = (id) => request(`/social/profiles/${id}/block/`, { method: "DELETE" });

// ---------- jobs ----------
export const getJobs = (params = {}) => request(`/social/jobs/?${qs(params)}`);
export const createJob = (data) => request("/social/jobs/", { method: "POST", body: data });
export const updateJob = (id, data) =>
  request(`/social/jobs/${id}/`, { method: "PATCH", body: data });
export const deleteJob = (id) => request(`/social/jobs/${id}/`, { method: "DELETE" });
export const applyToJob = (id) => request(`/social/jobs/${id}/apply/`, { method: "POST" });
export const getApplicants = (id) => request(`/social/jobs/${id}/applicants/`);

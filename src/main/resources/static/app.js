(() => {
  const TOKEN_KEY = "linkly.jwt";
  const pageSize = 20;
  const landingView = document.querySelector("#landing-view");
  const authView = document.querySelector("#auth-view");
  const appView = document.querySelector("#app-view");
  const authForm = document.querySelector("#auth-form");
  const authMessage = document.querySelector("#auth-message");
  const createForm = document.querySelector("#create-form");
  const createMessage = document.querySelector("#create-message");
  const guestForm = document.querySelector("#guest-form");
  const linksContainer = document.querySelector("#links-container");
  const pagination = document.querySelector("#pagination");
  let authMode = "login";
  let currentPage = 0;
  let totalPages = 0;

  const token = () => window.localStorage.getItem(TOKEN_KEY);

  function message(element, text, kind = "") {
    element.textContent = text;
    element.className = `form-message ${kind}`.trim();
  }

  function toast(text) {
    const element = document.querySelector("#toast");
    element.textContent = text;
    element.classList.add("show");
    window.setTimeout(() => element.classList.remove("show"), 2200);
  }

  async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body) headers.set("Content-Type", "application/json");
    if (token()) headers.set("Authorization", `Bearer ${token()}`);
    const response = await fetch(path, { ...options, headers });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401 && token()) signOut(false);
      const fields = data?.fields ? Object.values(data.fields).join(" ") : "";
      throw new Error(fields || data?.message || `Request failed (${response.status}).`);
    }
    return data;
  }

  function setAuthMode(mode) {
    authMode = mode;
    const isLogin = mode === "login";
    document.querySelector("#login-tab").classList.toggle("active", isLogin);
    document.querySelector("#register-tab").classList.toggle("active", !isLogin);
    document.querySelector("#login-tab").setAttribute("aria-selected", String(isLogin));
    document.querySelector("#register-tab").setAttribute("aria-selected", String(!isLogin));
    document.querySelector("#auth-title").textContent = isLogin ? "Sign in" : "Create account";
    document.querySelector("#auth-subtitle").textContent = isLogin ? "Sign in to manage your links and analytics." : "Create an account to start making links.";
    document.querySelector("#auth-submit").textContent = isLogin ? "Sign in" : "Create account";
    document.querySelector("#password").autocomplete = isLogin ? "current-password" : "new-password";
    message(authMessage, "");
  }

  function showWorkspace() {
    landingView.classList.add("hidden");
    authView.classList.add("hidden");
    appView.classList.remove("hidden");
    loadLinks(0);
  }

  function signOut(showNotice = true) {
    window.localStorage.removeItem(TOKEN_KEY);
    landingView.classList.remove("hidden");
    authView.classList.add("hidden");
    appView.classList.add("hidden");
    authForm.reset();
    message(authMessage, showNotice ? "You have been signed out." : "");
  }

  function formatDate(value) {
    if (!value) return "No expiry";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Expiry set" : `Expires ${date.toLocaleDateString()}`;
  }

  function makeButton(label, className, action, title) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.title = title;
    button.setAttribute("aria-label", title);
    button.addEventListener("click", action);
    return button;
  }

  function renderEmpty() {
    linksContainer.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const icon = document.createElement("div");
    icon.className = "empty-icon";
    icon.textContent = "↗";
    const title = document.createElement("b");
    title.textContent = "No links yet";
    const note = document.createElement("p");
    note.textContent = "Create your first short link above and it will show up here.";
    empty.append(icon, title, note);
    linksContainer.append(empty);
  }

  async function copyLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      toast("Short link copied");
    } catch {
      window.prompt("Copy your short link", url);
    }
  }

  async function toggleStats(row, code) {
    const existing = row.querySelector(".stats-panel");
    if (existing) {
      existing.remove();
      return;
    }
    const panel = document.createElement("div");
    panel.className = "stats-panel";
    panel.textContent = "Loading click insights…";
    row.append(panel);
    try {
      const stats = await request(`/api/links/${encodeURIComponent(code)}/stats`);
      panel.replaceChildren();
      const summary = document.createElement("div");
      summary.className = "stats-summary";
      for (const [label, value] of [["Total clicks", stats.totalClicks], ["Unique visitors", stats.uniqueVisitors]]) {
        const item = document.createElement("div");
        const number = document.createElement("b");
        number.textContent = Number(value || 0).toLocaleString();
        const caption = document.createElement("span");
        caption.textContent = label;
        item.append(number, caption);
        summary.append(item);
      }
      const days = document.createElement("div");
      days.className = "day-list";
      const recent = (stats.clicksPerDay || []).slice(-7);
      if (!recent.length) {
        const empty = document.createElement("span");
        empty.className = "day-chip";
        empty.textContent = "No daily activity yet";
        days.append(empty);
      }
      recent.forEach((day) => {
        const chip = document.createElement("span");
        chip.className = "day-chip";
        const date = new Date(`${day.date}T00:00:00`);
        chip.textContent = `${Number.isNaN(date.getTime()) ? day.date : date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${day.clicks}`;
        days.append(chip);
      });
      panel.append(summary, days);
    } catch (error) {
      panel.textContent = error.message;
      panel.classList.add("error");
    }
  }

  function renderLink(link) {
    const row = document.createElement("article");
    row.className = "link-row";
    const short = document.createElement("div");
    short.className = "short-link";
    const badge = document.createElement("span");
    badge.className = "link-badge";
    badge.textContent = "↗";
    const anchor = document.createElement("a");
    anchor.href = link.shortUrl;
    anchor.target = "_blank";
    anchor.rel = "noreferrer";
    anchor.textContent = link.shortUrl;
    anchor.title = link.shortUrl;
    short.append(badge, anchor);

    const destination = document.createElement("span");
    destination.className = "destination";
    destination.textContent = link.originalUrl;
    destination.title = link.originalUrl;

    const clicks = document.createElement("span");
    clicks.className = "click-count";
    const count = document.createElement("b");
    count.textContent = Number(link.clicks || 0).toLocaleString();
    clicks.append(count, document.createTextNode(" clicks"));

    const actions = document.createElement("div");
    actions.className = "row-actions";
    actions.append(
      makeButton("▣", "icon-button", () => copyLink(link.shortUrl), "Copy short link"),
      makeButton("⌁", "icon-button", () => toggleStats(row, link.code), "Show click insights"),
    );
    row.append(short, destination, clicks, actions);

    const details = document.createElement("div");
    details.className = "destination";
    details.textContent = `${formatDate(link.expiresAt)} · Created ${new Date(link.createdAt).toLocaleDateString()}`;
    details.style.gridColumn = "1 / -1";
    row.append(details);
    return row;
  }

  async function loadLinks(page = currentPage) {
    linksContainer.replaceChildren();
    const loading = document.createElement("div");
    loading.className = "empty-state";
    loading.textContent = "Loading your links…";
    linksContainer.append(loading);
    try {
      const result = await request(`/api/links?page=${page}&size=${pageSize}&sort=createdAt,desc`);
      currentPage = result.number ?? page;
      totalPages = result.totalPages ?? 0;
      if (!result.content?.length) renderEmpty();
      else linksContainer.replaceChildren(...result.content.map(renderLink));
      pagination.classList.toggle("hidden", totalPages <= 1);
      document.querySelector("#page-label").textContent = `Page ${currentPage + 1} of ${totalPages}`;
      document.querySelector("#previous-page").disabled = currentPage <= 0;
      document.querySelector("#next-page").disabled = currentPage >= totalPages - 1;
    } catch (error) {
      linksContainer.replaceChildren();
      const note = document.createElement("div");
      note.className = "empty-state";
      note.textContent = error.message;
      linksContainer.append(note);
    }
  }

  document.querySelector("#login-tab").addEventListener("click", () => setAuthMode("login"));
  document.querySelector("#register-tab").addEventListener("click", () => setAuthMode("register"));
  const openAuth = () => {
    landingView.classList.add("hidden");
    appView.classList.add("hidden");
    authView.classList.remove("hidden");
    setAuthMode("login");
  };
  document.querySelector("#open-auth").addEventListener("click", openAuth);
  document.querySelector("#back-home").addEventListener("click", () => {
    authView.classList.add("hidden");
    landingView.classList.remove("hidden");
  });

  guestForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = document.querySelector("#guest-submit");
    const form = new FormData(guestForm);
    const body = { url: form.get("url").trim() };
    const alias = form.get("alias").trim();
    const expiry = form.get("expiresAt");
    if (alias) body.alias = alias;
    if (expiry) body.expiresAt = new Date(expiry).toISOString();
    submit.disabled = true;
    message(document.querySelector("#guest-message"), "Creating your link…");
    try {
      const link = await request("/api/links/guest", { method: "POST", body: JSON.stringify(body) });
      const result = document.querySelector("#guest-result");
      result.replaceChildren();
      const heading = document.createElement("b");
      heading.textContent = "Your short link";
      const anchor = document.createElement("a");
      anchor.href = link.shortUrl;
      anchor.textContent = link.shortUrl;
      anchor.target = "_blank";
      anchor.rel = "noreferrer";
      const copy = makeButton("Copy", "button secondary", () => copyLink(link.shortUrl), "Copy short link");
      result.append(heading, anchor, copy);
      result.classList.remove("hidden");
      guestForm.reset();
      message(document.querySelector("#guest-message"), "Link created. Anonymous links are not attached to an account.", "success");
    } catch (error) {
      message(document.querySelector("#guest-message"), error.message, "error");
    } finally {
      submit.disabled = false;
    }
  });
  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = document.querySelector("#auth-submit");
    submit.disabled = true;
    message(authMessage, authMode === "login" ? "Signing in…" : "Creating your account…");
    const body = Object.fromEntries(new FormData(authForm));
    try {
      const result = await request(`/api/auth/${authMode}`, { method: "POST", body: JSON.stringify(body) });
      window.localStorage.setItem(TOKEN_KEY, result.token);
      message(authMessage, "");
      showWorkspace();
    } catch (error) {
      message(authMessage, error.message, "error");
    } finally {
      submit.disabled = false;
    }
  });

  createForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = document.querySelector("#create-submit");
    const form = new FormData(createForm);
    const body = { url: form.get("url").trim() };
    const alias = form.get("alias").trim();
    const expiry = form.get("expiresAt");
    if (alias) body.alias = alias;
    if (expiry) body.expiresAt = new Date(expiry).toISOString();
    submit.disabled = true;
    message(createMessage, "Creating your short link…");
    try {
      const link = await request("/api/links", { method: "POST", body: JSON.stringify(body) });
      createForm.reset();
      message(createMessage, "Your link is ready.", "success");
      await copyLink(link.shortUrl);
      await loadLinks(0);
    } catch (error) {
      message(createMessage, error.message, "error");
    } finally {
      submit.disabled = false;
    }
  });

  document.querySelector("#logout-button").addEventListener("click", () => signOut());
  document.querySelector("#refresh-button").addEventListener("click", () => loadLinks());
  document.querySelector("#previous-page").addEventListener("click", () => loadLinks(currentPage - 1));
  document.querySelector("#next-page").addEventListener("click", () => loadLinks(currentPage + 1));

  if (token()) showWorkspace();
})();

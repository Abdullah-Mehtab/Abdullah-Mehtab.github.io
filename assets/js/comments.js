(function () {
  const config = window.PORTFOLIO_CONFIG || {};
  const localPrefix = "abdullah-portfolio-comments:";
  let supabaseClientPromise = null;

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function sanitizePlainText(value, maxLength, options = {}) {
    const allowNewlines = options.allowNewlines === true;
    const raw = String(value || "");
    let text = raw.normalize ? raw.normalize("NFKC") : raw;

    text = text
      .replace(/<[^>]*>/g, " ")
      .replace(/[<>`]/g, "")
      .replace(/\b(?:javascript|data|vbscript)\s*:/gi, "")
      .replace(/\son[a-z0-9_-]+\s*=/gi, " ")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ");

    if (allowNewlines) {
      text = text
        .replace(/\r\n?/g, "\n")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n");
    } else {
      text = text.replace(/\s+/g, " ");
    }

    return text.trim().slice(0, maxLength).trim();
  }

  function sanitizeComment(comment) {
    return {
      id: comment.id || String(Date.now()),
      author_name: sanitizePlainText(comment.author_name || "Anonymous", 80) || "Anonymous",
      body: sanitizePlainText(comment.body || "", 1200, { allowNewlines: true }),
      created_at: comment.created_at || new Date().toISOString()
    };
  }

  function sanitizePayload(data) {
    const raw = {
      author_name: String(data.get("author_name") || ""),
      body: String(data.get("body") || "")
    };
    const clean = {
      author_name: sanitizePlainText(raw.author_name, 80),
      body: sanitizePlainText(raw.body, 1200, { allowNewlines: true })
    };

    return {
      payload: clean,
      wasCleaned: raw.author_name.trim() !== clean.author_name || raw.body.trim() !== clean.body
    };
  }

  function getThreadKey(root) {
    return {
      type: root.dataset.type || "page",
      slug: root.dataset.slug || window.location.pathname.replace(/[^\w-]+/g, "-") || "home"
    };
  }

  function isSupabaseConfigured() {
    return Boolean(config.supabaseUrl && config.supabaseAnonKey);
  }

  async function getSupabase() {
    if (!config.supabaseUrl || !config.supabaseAnonKey) return null;
    if (!supabaseClientPromise) {
      supabaseClientPromise = import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm")
        .then(({ createClient }) => createClient(config.supabaseUrl, config.supabaseAnonKey))
        .catch(() => {
          // A load that failed is not kept as the answer: the next call tries again, so a comment
          // can still send once the network is back, without a reload.
          supabaseClientPromise = null;
          return null;
        });
    }
    return supabaseClientPromise;
  }

  function readLocal(key) {
    try {
      const comments = JSON.parse(localStorage.getItem(localPrefix + key.type + ":" + key.slug)) || [];
      return comments.map(sanitizeComment).filter((comment) => comment.body);
    } catch (_) {
      return [];
    }
  }

  // The time of the last post is kept in storage so the 25 second gap survives a reload. A browser
  // that refuses storage gets no gap. It must not lose the comment, or be told a sent one failed.
  function readLastPostTime() {
    try {
      return Number(localStorage.getItem(localPrefix + "last-post") || 0);
    } catch (_) {
      return 0;
    }
  }

  function rememberPostTime() {
    try {
      localStorage.setItem(localPrefix + "last-post", String(Date.now()));
    } catch (_) {
      // Without storage there is no gap to keep.
    }
  }

  function writeLocal(key, comments) {
    localStorage.setItem(localPrefix + key.type + ":" + key.slug, JSON.stringify(comments));
  }

  async function loadComments(key) {
    const supabase = await getSupabase();
    if (!supabase) {
      return {
        mode: "local",
        comments: readLocal(key),
        // A configured backend that will not load is an outage. Reporting nothing here would make
        // it look identical to a thread nobody has posted in.
        warning: isSupabaseConfigured()
          ? "Comments are offline right now, not empty. Try again shortly."
          : ""
      };
    }

    const { data, error } = await supabase
      .from("comments")
      .select("id, author_name, body, created_at")
      .eq("content_type", key.type)
      .eq("content_slug", key.slug)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return {
        mode: "local",
        comments: readLocal(key),
        warning: "Comments could not be loaded right now, not empty. Try again shortly."
      };
    }

    return {
      mode: "supabase",
      comments: data || []
    };
  }

  async function saveComment(key, payload) {
    const supabase = await getSupabase();
    if (!supabase) {
      if (isSupabaseConfigured()) {
        // Saving locally here would report success for a comment that never left the browser and
        // that the site owner would never receive.
        throw new Error("comment-backend-unreachable");
      }
      const comments = readLocal(key);
      comments.unshift({
        id: window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        author_name: payload.author_name,
        body: payload.body,
        created_at: new Date().toISOString()
      });
      writeLocal(key, comments.slice(0, 50));
      return { message: "Saved." };
    }

    const { error } = await supabase.from("comments").insert({
      content_type: key.type,
      content_slug: key.slug,
      author_name: payload.author_name,
      body: payload.body
    });

    if (error) throw error;
    return { message: "Sent. It will appear after review." };
  }

  function render(root, result) {
    const list = root.querySelector(".comment-list");
    const note = root.querySelector(".comment-note");
    if (!list) return;

    if (note) {
      note.textContent = result.warning
        || (result.mode === "local" ? "" : "Comments are moderated before they show up.");
    }

    if (!result.comments.length) {
      list.innerHTML = result.warning
        ? '<div class="comment-item"><p>Comments are not loading. That is a connection problem, not an empty thread. Reload the page to try again.</p></div>'
        : '<div class="comment-item"><p>No comments yet. Suspiciously quiet.</p></div>';
      return;
    }

    list.innerHTML = result.comments.map((comment) => {
      const date = new Date(comment.created_at || Date.now());
      return `
        <article class="comment-item">
          <strong>${escapeHtml(comment.author_name || "Anonymous")}</strong>
          <time datetime="${escapeHtml(date.toISOString())}">${escapeHtml(date.toLocaleString())}</time>
          <p>${escapeHtml(comment.body || "")}</p>
        </article>
      `;
    }).join("");
  }

  function buildThread(root) {
    if (root.dataset.ready === "true") return;
    root.dataset.ready = "true";
    const title = root.dataset.title || "Comments";
    root.innerHTML = `
      <div class="comment-shell">
        <h3>${escapeHtml(title)}</h3>
        <p class="comment-note">Loading comments...</p>
        <form class="comment-form">
          <label>
            <span class="sr-only">Name</span>
            <input name="author_name" maxlength="80" placeholder="Name or handle" autocomplete="name" dir="auto" required>
          </label>
          <label>
            <span class="sr-only">Comment</span>
            <textarea name="body" maxlength="1200" placeholder="Say something useful, funny, or specific enough to prove you were here." dir="auto" required></textarea>
          </label>
          <input class="hidden-field" name="website" tabindex="-1" autocomplete="off">
          <button class="button primary" type="submit">Post comment</button>
          <div class="comment-status" aria-live="polite"></div>
        </form>
        <div class="comment-list"></div>
      </div>
    `;

    const key = getThreadKey(root);
    const status = root.querySelector(".comment-status");
    const form = root.querySelector("form");

    loadComments(key).then((result) => render(root, result));

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      if (data.get("website")) return;

      if (Date.now() - readLastPostTime() < 25000) {
        status.textContent = "Slow down a bit. The internet will survive 25 seconds.";
        return;
      }

      const { payload, wasCleaned } = sanitizePayload(data);
      if (!payload.author_name || !payload.body) {
        status.textContent = "Use plain text. Empty markup does not count as a comment.";
        return;
      }

      status.textContent = "Posting...";
      try {
        const result = await saveComment(key, payload);
        rememberPostTime();
        form.reset();
        status.textContent = wasCleaned
          ? `${result.message} Unsafe markup was removed before saving.`
          : result.message;
        loadComments(key).then((loaded) => render(root, loaded));
      } catch (_) {
        status.textContent = "Comment did not send. The server is not reachable right now, so nothing was saved. Your text is still in the box: try again in a minute.";
      }
    });
  }

  function setupLazyThreads() {
    const roots = Array.from(document.querySelectorAll("[data-comments]"));
    if (!roots.length) return;

    roots.forEach((root) => {
      if (root.dataset.ready === "true" || root.innerHTML.trim()) return;
      root.innerHTML = '<div class="comment-shell"><p class="comment-note">Comments load when this section is nearby.</p></div>';
    });

    if (!("IntersectionObserver" in window)) {
      roots.forEach(buildThread);
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        buildThread(entry.target);
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "260px 0px", threshold: 0 });

    roots.forEach((root) => observer.observe(root));
  }

  document.addEventListener("DOMContentLoaded", setupLazyThreads);
})();

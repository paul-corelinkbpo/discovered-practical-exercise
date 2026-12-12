import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";

const SESSION_AGE = 60 * 60 * 1000;
const COOKIE_NAME = "discovered_session";

export function enable_password_lock(app, password) {
  if (!password) return;

  const password_hash = createHash("sha256").update(password).digest();
  const login_page = readFileSync(new URL("./login.html", import.meta.url), "utf8");
  const styles_path = fileURLToPath(new URL("./public/styles.css", import.meta.url));

  const sessions = new Map();
  const cookie_prefix = `${COOKIE_NAME}=`;

  function signed_in(request) {
    const cookie = request.headers.cookie?.split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(cookie_prefix));
    if (!cookie) return false;

    const token = cookie.slice(cookie_prefix.length);
    const expires_at = sessions.get(token);
    if (expires_at === undefined) return false;
    if (expires_at > Date.now()) return true;

    sessions.delete(token);
    return false;
  }

  app.get("/styles.css", (_request, response) => response.sendFile(styles_path));

  app.get("/login", (request, response) => {
    response.set("Cache-Control", "no-store");
    if (signed_in(request)) return response.redirect("/");
    response.send(login_page);
  });

  app.post("/login", express.urlencoded({ extended: false, limit: "2kb" }), (request, response) => {
    response.set("Cache-Control", "no-store");

    const submitted = request.body?.password;
    const submitted_hash = typeof submitted === "string" && createHash("sha256").update(submitted).digest();
    if (!submitted_hash || !timingSafeEqual(password_hash, submitted_hash)) {
      const message = '<p class="login_error" role="alert">Incorrect password.</p>';
      return response.status(401).send(login_page.replace("<!-- password_error -->", message));
    }

    const now = Date.now();
    for (const [token, expires_at] of sessions) {
      if (expires_at <= now) sessions.delete(token);
    }

    const token = randomBytes(32).toString("hex");
    sessions.set(token, now + SESSION_AGE);

    response.cookie(COOKIE_NAME, token, {
      maxAge: SESSION_AGE,
      httpOnly: true,
      sameSite: "strict",
      secure: request.secure,
    });
    response.redirect(303, "/");
  });

  app.use((request, response, next) => {
    response.set("Cache-Control", "no-store");
    if (signed_in(request)) return next();

    if (request.path === "/jobs" || request.path.startsWith("/jobs/")) {
      return response.status(401).json({ error: "Sign in to run or view reports." });
    }
    response.redirect("/login");
  });
}

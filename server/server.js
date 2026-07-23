/**
 * ============================================================
 * ListingPress — Backend (server.js)
 * POD Launch Pro · Secure AI Etsy Listing Web App
 * ------------------------------------------------------------
 * Node.js + Express + Supabase + OpenAI
 *
 * SECURITY MODEL
 * - OpenAI key + hidden workflow live ONLY here (server-side)
 * - Access controlled by Systeme.io webhooks (grant/revoke)
 * - JWT auth via Supabase; admin routes require role=admin
 * - Retention: listings auto-delete >7d, images >24h
 *
 * ENV (.env)
 *   PORT=3001
 *   SUPABASE_URL=...
 *   SUPABASE_SERVICE_ROLE_KEY=...   (server only — never expose)
 *   OPENAI_API_KEY=...
 *   SYSTEME_WEBHOOK_SECRET=...
 *   ADMIN_EMAILS=nigel@podlaunchpro.com
 *   CLIENT_ORIGIN=https://app.podlaunchpro.com
 * ============================================================
 */

import express from "express";
import cors from "cors";
import crypto from "crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { enforceLimits } from "./lib/limits.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* ------------------------------------------------------------------ */
/* Clients                                                             */
/* ------------------------------------------------------------------ */
/* Secret (a.k.a. service-role) key — full access, never leaves the server.
   Supabase's newer key format is SUPABASE_SECRET_KEY; the legacy name is
   kept as a fallback so existing deployments keep working. */
const SUPABASE_SECRET =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

/* Publishable (a.k.a. anon) key — used only to exchange an email+password
   for a user session. Signing in with the secret key would mint a token
   carrying elevated claims. */
const SUPABASE_PUBLISHABLE =
  process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

for (const [name, value] of Object.entries({
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SECRET_KEY: SUPABASE_SECRET,
  SUPABASE_PUBLISHABLE_KEY: SUPABASE_PUBLISHABLE,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
})) {
  if (!value) {
    console.error(`FATAL: ${name} is not set. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
}

const supabase = createClient(process.env.SUPABASE_URL, SUPABASE_SECRET, {
  auth: { persistSession: false },
});

const supabasePublic = createClient(process.env.SUPABASE_URL, SUPABASE_PUBLISHABLE, {
  auth: { persistSession: false },
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  // optional override for an Azure/proxy endpoint or a local test double
  ...(process.env.OPENAI_BASE_URL ? { baseURL: process.env.OPENAI_BASE_URL } : {}),
});

const app = express();
app.use(express.json({ limit: "1mb" }));

/* ------------------------------------------------------------------ */
/* CORS                                                                */
/* An origin is allowed when it is in the CLIENT_ORIGIN allowlist, is  */
/* localhost (dev), or is one of this project's *.vercel.app           */
/* deployments (member client / admin console / preview URLs). The     */
/* frontends authenticate with Bearer tokens, not cookies, so this is  */
/* safe; a matched origin is reflected exactly (never "*").            */
/* ------------------------------------------------------------------ */
const CORS_ALLOWLIST = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true; // curl, server-to-server, same-origin
  if (CORS_ALLOWLIST.includes(origin)) return true;
  try {
    const { hostname } = new URL(origin);
    if (hostname === "localhost" || hostname === "127.0.0.1") return true;
    if (hostname.endsWith(".vercel.app")) return true;
  } catch {
    /* malformed origin header */
  }
  return false;
}

app.use(
  cors({
    origin: (origin, cb) => cb(null, isAllowedOrigin(origin)),
    credentials: true,
  })
);

// uploads kept in memory only — analysed then discarded (never written to disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) =>
    file.mimetype.startsWith("image/")
      ? cb(null, true)
      : cb(new Error("Only image uploads are allowed")),
});

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */
const PLAN_LIMITS = { monthly: 50, annual: 100, lifetime: Infinity };
const LISTING_RETENTION_DAYS = 7;
const IMAGE_RETENTION_HOURS = 24;

/* ------------------------------------------------------------------ */
/* Global settings — editable from the admin panel                     */
/* ------------------------------------------------------------------ */
const SETTINGS_DEFAULTS = {
  limits: { monthly: PLAN_LIMITS.monthly, annual: PLAN_LIMITS.annual },
  retention: { listing_days: LISTING_RETENTION_DAYS, image_hours: IMAGE_RETENTION_HOURS },
};

/**
 * app_settings.value is jsonb in db.sql, but an existing table in a shared
 * project may declare it as text. Accept both: an object comes back as-is,
 * a string is parsed. Settings are always written as a JSON string, which
 * round-trips correctly through either column type.
 */
function parseSettingValue(v) {
  if (v == null) return null;
  if (typeof v === "object") return v;
  try {
    return JSON.parse(v);
  } catch {
    return null;
  }
}

async function readSettings() {
  const out = {
    limits: { ...SETTINGS_DEFAULTS.limits },
    retention: { ...SETTINGS_DEFAULTS.retention },
  };
  const { data } = await supabase
    .from("app_settings")
    .select("key, value")
    .in("key", ["limits", "retention"]);
  for (const row of data ?? []) {
    const parsed = parseSettingValue(row.value);
    if (parsed && out[row.key]) out[row.key] = { ...out[row.key], ...parsed };
  }
  return out;
}

/** Monthly allowance for a profile: per-user override → plan default → none. */
async function limitFor(profile) {
  if (profile.custom_limit !== null && profile.custom_limit !== undefined)
    return profile.custom_limit;
  if (profile.lifetime === true || profile.plan === "lifetime") return Infinity;
  const { limits } = await readSettings();
  return limits[profile.plan] ?? 0;
}

/* ---- prompts & model settings — see PROMPTS.md ---------------------- */

// PROMPTS.md §2 — step 1, the mockup analysis. Code-owned: the admin panel
// only edits the master workflow (§3), which lives in the database.
const VISION_PROMPT = fs
  .readFileSync(path.join(__dirname, "prompts", "vision.txt"), "utf8")
  .trim();

// PROMPTS.md §5 — model and temperature are server-side settings. A workflow
// version may override the model; temperature is never client-controllable.
const DEFAULT_MODEL = process.env.OPENAI_MODEL || "gpt-4o";
const TEMPERATURE = Number(process.env.OPENAI_TEMPERATURE ?? 0.7);
const VISION_TEMPERATURE = 0.2; // step 1 must stay factual, not creative

// PROMPTS.md §6 — Etsy's hard caps, applied by enforceLimits() below.
// Lives in lib/limits.js so it can be unit-tested without booting the API.

/* ------------------------------------------------------------------ */
/* Middleware — auth                                                   */
/* ------------------------------------------------------------------ */
async function requireAuth(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    if (!token) return res.status(401).json({ error: "Not authenticated" });

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user)
      return res.status(401).json({ error: "Invalid or expired session" });

    // load profile + membership (server-side access check — no URL bypass)
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    if (!profile) return res.status(403).json({ error: "No profile found" });
    if (profile.status === "blocked")
      return res.status(403).json({ error: "Your account has been blocked. Contact support." });

    // lifetime is permanent — the boolean column is the source of truth,
    // the plan string is only a fallback for rows written before it existed
    const isLifetime = profile.lifetime === true || profile.plan === "lifetime";

    // a failed payment opens a 3-day grace window; access continues until it closes
    const inGrace =
      profile.status === "grace" &&
      profile.grace_until &&
      new Date(profile.grace_until) > new Date();

    if (!isLifetime && profile.status !== "active" && !inGrace)
      return res.status(403).json({
        error: "Your membership is not active. Renew on Systeme.io to restore access.",
      });

    req.user = data.user;
    req.profile = profile;
    next();
  } catch {
    res.status(401).json({ error: "Authentication failed" });
  }
}

function requireAdmin(req, res, next) {
  const admins = (process.env.ADMIN_EMAILS || "").split(",").map((s) => s.trim());
  if (req.profile?.role === "admin" || admins.includes(req.user?.email))
    return next();
  res.status(403).json({ error: "Admin access required" });
}

/* ================================================================== */
/* AUTH ROUTES                                                         */
/* ================================================================== */

app.post("/api/auth/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 8)
    return res.status(400).json({ error: "Name, email and 8+ char password required" });

  // account is created but stays inactive until Systeme.io confirms purchase
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error) return res.status(400).json({ error: error.message });

  // the on_auth_user_created trigger has already inserted the profile and
  // merged in anything Systeme.io pre-provisioned for this email, so only
  // fill in the display name — never overwrite plan/status here.
  await supabase.from("profiles").update({ full_name: name }).eq("id", data.user.id);

  const { data: profile } = await supabase
    .from("profiles").select("plan, status").eq("id", data.user.id).single();

  res.json({
    ok: true,
    plan: profile?.plan ?? null,
    status: profile?.status ?? "pending_payment",
    message:
      profile?.status === "active"
        ? "Account created — your membership is already active."
        : "Account created. Complete checkout on Systeme.io to activate.",
  });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const { data, error } = await supabasePublic.auth.signInWithPassword({ email, password });
  if (error) return res.status(401).json({ error: "Wrong email or password" });

  const { data: profile } = await supabase
    .from("profiles").select("*").eq("id", data.user.id).single();

  res.json({
    token: data.session.access_token,
    user: {
      id: data.user.id,
      email,
      name: profile?.full_name,
      plan: profile?.plan,
      status: profile?.status,
    },
  });
});

app.post("/api/auth/reset-password", async (req, res) => {
  const { email } = req.body;
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.CLIENT_ORIGIN}/#/reset`,
  });
  // always 200 — don't leak which emails exist
  res.json({ ok: true, message: "If that email exists, a reset link has been sent." });
});

/* ================================================================== */
/* GENERATION — the hidden workflow runs HERE, server-side only        */
/* ================================================================== */

app.post("/api/generate", requireAuth, upload.single("mockup"), async (req, res) => {
  try {
    const { product_type, size, material, colors, variants } = req.body;
    if (!req.file) return res.status(400).json({ error: "Mockup image required" });
    if (!product_type) return res.status(400).json({ error: "Product type required" });

    /* ---- usage limit check ---- */
    const limit = await limitFor(req.profile);
    const monthStart = new Date();
    monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);

    const { count } = await supabase
      .from("usage_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", req.user.id)
      .gte("created_at", monthStart.toISOString());

    if ((count ?? 0) >= limit)
      return res.status(429).json({
        error: `Monthly limit reached (${limit}). Resets on the 1st.`,
      });

    /* ---- load the HIDDEN workflow from DB (editable by admin) ---- */
    const { data: wf } = await supabase
      .from("workflow_settings")
      .select("prompt_template, model")
      .eq("active", true)
      .single();

    const model = wf?.model || DEFAULT_MODEL;

    /* ---- step 1: vision analysis of the mockup (in-memory buffer) ---- */
    const b64 = req.file.buffer.toString("base64");
    const vision = await openai.chat.completions.create({
      model,
      max_tokens: 250,
      temperature: VISION_TEMPERATURE,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: VISION_PROMPT },
            {
              type: "image_url",
              image_url: { url: `data:${req.file.mimetype};base64,${b64}` },
            },
          ],
        },
      ],
    });
    const imageAnalysis = vision.choices[0].message.content;

    // image buffer is garbage-collected after this request — nothing persisted.

    /* ---- step 2: run the client's workflow with variables filled ---- */
    const prompt = (wf?.prompt_template || "")
      .replaceAll("{{product_type}}", product_type)
      .replaceAll("{{size}}", size || "")
      .replaceAll("{{material}}", material || "")
      .replaceAll("{{colors}}", colors || "")
      .replaceAll("{{variants}}", variants || "")
      .replaceAll("{{image_analysis}}", imageAnalysis);

    const gen = await openai.chat.completions.create({
      model,
      max_tokens: 1200,
      temperature: TEMPERATURE,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    });

    let listing;
    try {
      listing = JSON.parse(gen.choices[0].message.content);
    } catch {
      return res.status(502).json({ error: "Generation failed to parse. Try again." });
    }

    // PROMPTS.md §6 — trim to Etsy's caps even if the model overran
    listing = enforceLimits(listing);

    /* ---- persist listing (retention window from settings) + usage log ---- */
    const { retention } = await readSettings();
    const expiresAt = new Date(Date.now() + retention.listing_days * 864e5);
    const { data: saved } = await supabase
      .from("listings")
      .insert({
        user_id: req.user.id,
        product_type,
        title: listing.title,
        description: listing.description,
        tags: listing.tags,
        meta_description: listing.meta_description,
        alt_text: listing.alt_text,
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();

    await supabase.from("usage_logs").insert({
      user_id: req.user.id,
      listing_id: saved?.id,
      model,
      tokens_used: (vision.usage?.total_tokens || 0) + (gen.usage?.total_tokens || 0),
    });

    res.json({ listing: saved, remaining: limit === Infinity ? null : limit - count - 1 });
  } catch (err) {
    console.error("generate error:", err.message);
    res.status(500).json({ error: "Generation failed. Please try again." });
  }
});

/* ---- listing history (only rows not yet expired) ---- */
app.get("/api/listings", requireAuth, async (req, res) => {
  const { data } = await supabase
    .from("listings")
    .select("id, product_type, title, created_at, expires_at")
    .eq("user_id", req.user.id)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  res.json({ listings: data ?? [] });
});

app.get("/api/listings/:id", requireAuth, async (req, res) => {
  const { data } = await supabase
    .from("listings")
    .select("*")
    .eq("id", req.params.id)
    .eq("user_id", req.user.id)
    .gt("expires_at", new Date().toISOString())
    .single();
  if (!data) return res.status(404).json({ error: "Listing not found or expired" });
  res.json({ listing: data });
});

app.get("/api/usage", requireAuth, async (req, res) => {
  const monthStart = new Date();
  monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);
  const { count } = await supabase
    .from("usage_logs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", req.user.id)
    .gte("created_at", monthStart.toISOString());
  const limit = await limitFor(req.profile);
  res.json({ used: count ?? 0, limit: limit === Infinity ? null : limit, plan: req.profile.plan });
});

/* ================================================================== */
/* SYSTEME.IO WEBHOOK — automatic grant / revoke                       */
/* ================================================================== */

function verifySystemeSignature(req) {
  const sig = req.headers["x-systeme-signature"];
  if (!sig || !process.env.SYSTEME_WEBHOOK_SECRET) return false;
  const digest = crypto
    .createHmac("sha256", process.env.SYSTEME_WEBHOOK_SECRET)
    .update(JSON.stringify(req.body))
    .digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(digest));
  } catch {
    return false;
  }
}

app.post("/api/webhooks/systeme", async (req, res) => {
  if (!verifySystemeSignature(req))
    return res.status(401).json({ error: "Invalid signature" });

  const event = req.body; // { type, customer: { email }, product: { plan } ... }
  const email = event?.customer?.email?.toLowerCase();
  const plan = event?.product?.plan; // 'monthly' | 'annual' | 'lifetime'
  if (!email) return res.status(400).json({ error: "No customer email in payload" });

  const log = async (action, detail) =>
    supabase.from("webhook_events").insert({ event_type: event.type, email, action, detail });

  const { data: profile } = await supabase
    .from("profiles").select("id, plan, lifetime").eq("email", email).maybeSingle();

  switch (event.type) {
    /* purchase → grant access (lifetime flagged permanent) */
    case "sale.completed":
    case "subscription.started": {
      const patch = { plan, status: "active", grace_until: null };
      if (plan === "lifetime") patch.lifetime = true;
      if (profile) {
        await supabase.from("profiles").update(patch).eq("id", profile.id);
      } else {
        // purchased before creating an account — park the access by email.
        // handle_new_user() merges it into the profile at signup.
        await supabase
          .from("pending_access")
          .upsert(
            { email, plan, status: "active", lifetime: plan === "lifetime", grace_until: null },
            { onConflict: "email" }
          );
      }
      await log("grant", `plan=${plan}`);
      break;
    }

    /* cancellation / expiry → revoke (lifetime always kept) */
    case "subscription.cancelled":
    case "subscription.expired": {
      if (profile) {
        if (!profile.lifetime && profile.plan !== "lifetime") {
          await supabase.from("profiles").update({ status: "inactive" }).eq("id", profile.id);
          await log("revoke", event.type);
        }
      } else {
        // never registered — drop the parked purchase unless it was lifetime
        await supabase.from("pending_access").delete().eq("email", email).eq("lifetime", false);
        await log("revoke", `${event.type} (pending)`);
      }
      break;
    }

    /* failed payment → suspend with 3-day grace */
    case "payment.failed": {
      const graceUntil = new Date(Date.now() + 3 * 864e5).toISOString();
      if (profile) {
        if (!profile.lifetime && profile.plan !== "lifetime") {
          await supabase.from("profiles")
            .update({ status: "grace", grace_until: graceUntil }).eq("id", profile.id);
          await log("suspend", "grace 3d");
        }
      } else {
        await supabase.from("pending_access")
          .update({ status: "grace", grace_until: graceUntil })
          .eq("email", email).eq("lifetime", false);
        await log("suspend", "grace 3d (pending)");
      }
      break;
    }

    /* payment recovered → restore */
    case "payment.recovered": {
      if (profile) {
        await supabase.from("profiles")
          .update({ status: "active", grace_until: null }).eq("id", profile.id);
      } else {
        await supabase.from("pending_access")
          .update({ status: "active", grace_until: null }).eq("email", email);
      }
      await log("grant", "payment recovered");
      break;
    }

    default:
      await log("ignored", event.type);
  }

  res.json({ received: true });
});

/* ================================================================== */
/* ADMIN ROUTES                                                        */
/* ================================================================== */

app.get("/api/admin/users", requireAuth, requireAdmin, async (_req, res) => {
  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, plan, status, custom_limit, created_at")
    .order("created_at", { ascending: false });
  res.json({ users: data ?? [] });
});

app.post("/api/admin/users", requireAuth, requireAdmin, async (req, res) => {
  const { email, name, plan } = req.body;
  const tempPassword = crypto.randomBytes(9).toString("base64url");
  const { data, error } = await supabase.auth.admin.createUser({
    email, password: tempPassword, email_confirm: true, user_metadata: { name },
  });
  if (error) return res.status(400).json({ error: error.message });
  await supabase.from("profiles").upsert({
    id: data.user.id, email, full_name: name, plan, status: "active",
    lifetime: plan === "lifetime",
  });
  await supabase.auth.resetPasswordForEmail(email); // invite = set-password email
  res.json({ ok: true });
});

app.patch("/api/admin/users/:id", requireAuth, requireAdmin, async (req, res) => {
  const allowed = (({ status, plan, custom_limit }) => ({ status, plan, custom_limit }))(req.body);
  Object.keys(allowed).forEach((k) => allowed[k] === undefined && delete allowed[k]);
  const { error } = await supabase.from("profiles").update(allowed).eq("id", req.params.id);
  if (error) return res.status(400).json({ error: error.message });
  res.json({ ok: true });
});

app.delete("/api/admin/users/:id", requireAuth, requireAdmin, async (req, res) => {
  await supabase.from("listings").delete().eq("user_id", req.params.id);
  await supabase.from("usage_logs").delete().eq("user_id", req.params.id);
  await supabase.from("profiles").delete().eq("id", req.params.id);
  await supabase.auth.admin.deleteUser(req.params.id).catch(() => {});
  res.json({ ok: true });
});

/* ---- workflow editor (client edits the hidden prompt himself) ---- */
app.get("/api/admin/workflow", requireAuth, requireAdmin, async (_req, res) => {
  const { data } = await supabase
    .from("workflow_settings").select("*").eq("active", true).single();
  res.json({ workflow: data });
});

app.put("/api/admin/workflow", requireAuth, requireAdmin, async (req, res) => {
  const { prompt_template, model } = req.body;
  if (!prompt_template) return res.status(400).json({ error: "prompt_template required" });
  // keep version history: deactivate old, insert new
  await supabase.from("workflow_settings").update({ active: false }).eq("active", true);
  const { data, error } = await supabase
    .from("workflow_settings")
    .insert({ prompt_template, model: model || "gpt-4o", active: true })
    .select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json({ workflow: data });
});

/* ---- workflow version history + restore ---- */
app.get("/api/admin/workflow/versions", requireAuth, requireAdmin, async (_req, res) => {
  const { data } = await supabase
    .from("workflow_settings")
    .select("id, model, active, created_at")
    .order("created_at", { ascending: false })
    .limit(25);
  res.json({ versions: data ?? [] });
});

app.post("/api/admin/workflow/restore/:id", requireAuth, requireAdmin, async (req, res) => {
  const { data: old } = await supabase
    .from("workflow_settings")
    .select("prompt_template, model")
    .eq("id", req.params.id)
    .maybeSingle();
  if (!old) return res.status(404).json({ error: "Version not found" });

  await supabase.from("workflow_settings").update({ active: false }).eq("active", true);
  const { data, error } = await supabase
    .from("workflow_settings")
    .insert({ prompt_template: old.prompt_template, model: old.model, active: true })
    .select()
    .single();
  if (error) return res.status(400).json({ error: error.message });
  res.json({ workflow: data });
});

/* ---- run a test generation without an upload (PROMPTS.md §5) ---- */
app.post("/api/admin/workflow/test", requireAuth, requireAdmin, async (req, res) => {
  try {
    const sample = {
      product_type: "Mug",
      size: "11oz, 15oz",
      material: "Ceramic",
      colors: "White",
      variants: "11oz, 15oz",
      image_analysis:
        "A white ceramic mug photographed on a light wooden table, printed with a " +
        "minimal botanical line drawing of a monstera leaf in dark green. The style is " +
        "modern and calm, aimed at plant lovers and people who like understated homeware.",
      ...(req.body?.inputs || {}),
    };

    const { data: wf } = await supabase
      .from("workflow_settings")
      .select("prompt_template, model")
      .eq("active", true)
      .single();
    if (!wf) return res.status(404).json({ error: "No active workflow" });

    let prompt = wf.prompt_template;
    for (const [k, v] of Object.entries(sample)) prompt = prompt.replaceAll(`{{${k}}}`, v ?? "");

    const gen = await openai.chat.completions.create({
      model: wf.model || DEFAULT_MODEL,
      max_tokens: 1200,
      temperature: TEMPERATURE,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    });

    let listing;
    try {
      listing = enforceLimits(JSON.parse(gen.choices[0].message.content));
    } catch {
      return res.status(502).json({ error: "The workflow did not return valid JSON." });
    }

    // nothing is saved — this is a dry run against the live prompt
    res.json({
      listing,
      inputs: sample,
      tokens: gen.usage?.total_tokens ?? 0,
      unfilled: (prompt.match(/\{\{[a-z_]+\}\}/g) || []),
    });
  } catch (err) {
    console.error("workflow test error:", err.message);
    res.status(500).json({ error: "Test generation failed. " + err.message });
  }
});

/* ---- global settings: default plan limits + retention ---- */
app.get("/api/admin/settings", requireAuth, requireAdmin, async (_req, res) => {
  res.json({ settings: await readSettings() });
});

app.put("/api/admin/settings", requireAuth, requireAdmin, async (req, res) => {
  const { limits, retention } = req.body || {};
  const rows = [];

  if (limits) {
    const monthly = Number(limits.monthly);
    const annual = Number(limits.annual);
    if (!Number.isFinite(monthly) || monthly < 0 || !Number.isFinite(annual) || annual < 0)
      return res.status(400).json({ error: "Limits must be positive numbers" });
    rows.push({ key: "limits", value: JSON.stringify({ monthly, annual }) });
  }

  if (retention) {
    const listing_days = Number(retention.listing_days);
    const image_hours = Number(retention.image_hours);
    if (!Number.isFinite(listing_days) || listing_days < 1 || !Number.isFinite(image_hours) || image_hours < 1)
      return res.status(400).json({ error: "Retention values must be at least 1" });
    rows.push({ key: "retention", value: JSON.stringify({ listing_days, image_hours }) });
  }

  if (!rows.length) return res.status(400).json({ error: "Nothing to save" });

  const { error } = await supabase.from("app_settings").upsert(rows, { onConflict: "key" });
  if (error) return res.status(400).json({ error: error.message });

  res.json({ settings: await readSettings() });
});

app.get("/api/admin/stats", requireAuth, requireAdmin, async (_req, res) => {
  const monthStart = new Date();
  monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 864e5).toISOString();

  const [
    { count: activeUsers },
    { count: lifetimeUsers },
    { count: monthListings },
    { data: events },
    { data: monthUsage },
    { data: recentUsage },
    { data: profiles },
  ] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("lifetime", true),
    supabase.from("usage_logs").select("*", { count: "exact", head: true }).gte("created_at", monthStart.toISOString()),
    supabase.from("webhook_events").select("*").order("created_at", { ascending: false }).limit(25),
    supabase.from("usage_logs").select("tokens_used").gte("created_at", monthStart.toISOString()),
    supabase.from("usage_logs").select("user_id").gte("created_at", thirtyDaysAgo),
    supabase.from("profiles").select("id, full_name, email, plan"),
  ]);

  const tokensThisMonth = (monthUsage ?? []).reduce((n, r) => n + (r.tokens_used || 0), 0);

  // blended $/1k tokens — set OPENAI_COST_PER_1K_TOKENS to your actual rate
  const rate = Number(process.env.OPENAI_COST_PER_1K_TOKENS ?? 0.005);
  const estimatedSpend = +((tokensThisMonth / 1000) * rate).toFixed(2);

  const byUser = new Map();
  for (const row of recentUsage ?? [])
    byUser.set(row.user_id, (byUser.get(row.user_id) || 0) + 1);

  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));
  const topUsers = [...byUser.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, listings]) => ({
      id,
      name: profileById.get(id)?.full_name || profileById.get(id)?.email || "Unknown",
      plan: profileById.get(id)?.plan || null,
      listings,
    }));

  res.json({
    activeUsers: activeUsers ?? 0,
    lifetimeUsers: lifetimeUsers ?? 0,
    monthListings: monthListings ?? 0,
    tokensThisMonth,
    estimatedSpend,
    costRate: rate,
    topUsers,
    recentEvents: events ?? [],
  });
});

/* ================================================================== */
/* RETENTION CRON — listings >7d, any stray images >24h                */
/* ================================================================== */

async function retentionSweep() {
  const now = new Date().toISOString();

  const { count: deletedListings } = await supabase
    .from("listings")
    .delete({ count: "exact" })
    .lt("expires_at", now);

  // uploads are processed in-memory and never stored, but if a storage
  // bucket is ever enabled, sweep anything older than the configured ceiling:
  const { retention } = await readSettings();
  const cutoff = new Date(Date.now() - retention.image_hours * 36e5).toISOString();
  try {
    const { data: files } = await supabase.storage.from("uploads").list("", { limit: 100 });
    const stale = (files ?? []).filter((f) => f.created_at < cutoff).map((f) => f.name);
    if (stale.length) await supabase.storage.from("uploads").remove(stale);
  } catch { /* bucket not in use — in-memory mode */ }

  console.log(`[retention] swept at ${now} — listings removed: ${deletedListings ?? 0}`);
}
setInterval(retentionSweep, 60 * 60 * 1000); // hourly
retentionSweep();

/* ------------------------------------------------------------------ */
app.get("/health", (_req, res) => res.json({ ok: true, service: "listingpress-api" }));

app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(400).json({ error: err.message || "Request failed" });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`ListingPress API running on :${PORT}`));

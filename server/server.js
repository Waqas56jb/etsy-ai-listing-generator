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
import multer from "multer";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";

dotenv.config();

/* ------------------------------------------------------------------ */
/* Clients                                                             */
/* ------------------------------------------------------------------ */
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY, // service role: server-side only
  { auth: { persistSession: false } }
);

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN?.split(",") ?? "*",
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
    if (profile.status !== "active" && profile.plan !== "lifetime")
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
  if (!name || !email || !password?.length >= 8)
    return res.status(400).json({ error: "Name, email and 8+ char password required" });

  // account is created but stays inactive until Systeme.io confirms purchase
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error) return res.status(400).json({ error: error.message });

  await supabase.from("profiles").upsert({
    id: data.user.id,
    email,
    full_name: name,
    plan: null,
    status: "pending_payment",
  });

  res.json({ ok: true, message: "Account created. Complete checkout on Systeme.io to activate." });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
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
    const limit =
      req.profile.custom_limit ?? PLAN_LIMITS[req.profile.plan] ?? 0;
    const monthStart = new Date();
    monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);

    const { count } = await supabase
      .from("usage_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", req.user.id)
      .gte("created_at", monthStart.toISOString());

    if (count >= limit)
      return res.status(429).json({
        error: `Monthly limit reached (${limit}). Resets on the 1st.`,
      });

    /* ---- load the HIDDEN workflow from DB (editable by admin) ---- */
    const { data: wf } = await supabase
      .from("workflow_settings")
      .select("prompt_template, model")
      .eq("active", true)
      .single();

    const model = wf?.model || "gpt-4o";

    /* ---- step 1: vision analysis of the mockup (in-memory buffer) ---- */
    const b64 = req.file.buffer.toString("base64");
    const vision = await openai.chat.completions.create({
      model,
      max_tokens: 250,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Describe this product mockup for an e-commerce listing: design subject, art style, mood, colours, and who would buy it. 3-4 sentences, factual.",
            },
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
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
    });

    let listing;
    try {
      listing = JSON.parse(gen.choices[0].message.content);
    } catch {
      return res.status(502).json({ error: "Generation failed to parse. Try again." });
    }

    /* ---- persist listing (7-day retention) + usage log ---- */
    const expiresAt = new Date(Date.now() + LISTING_RETENTION_DAYS * 864e5);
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
  const limit = req.profile.custom_limit ?? PLAN_LIMITS[req.profile.plan] ?? 0;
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
    .from("profiles").select("id, plan").eq("email", email).single();

  switch (event.type) {
    /* purchase → grant access (lifetime flagged permanent) */
    case "sale.completed":
    case "subscription.started": {
      const patch = { plan, status: "active" };
      if (plan === "lifetime") patch.lifetime = true;
      if (profile) {
        await supabase.from("profiles").update(patch).eq("id", profile.id);
      } else {
        // purchased before creating an account — pre-provision by email
        await supabase.from("profiles").insert({ email, ...patch, status: "active" });
      }
      await log("grant", `plan=${plan}`);
      break;
    }

    /* cancellation / expiry → revoke (lifetime always kept) */
    case "subscription.cancelled":
    case "subscription.expired": {
      if (profile && profile.plan !== "lifetime") {
        await supabase.from("profiles").update({ status: "inactive" }).eq("id", profile.id);
        await log("revoke", event.type);
      }
      break;
    }

    /* failed payment → suspend with 3-day grace */
    case "payment.failed": {
      if (profile && profile.plan !== "lifetime") {
        const graceUntil = new Date(Date.now() + 3 * 864e5).toISOString();
        await supabase.from("profiles")
          .update({ status: "grace", grace_until: graceUntil }).eq("id", profile.id);
        await log("suspend", "grace 3d");
      }
      break;
    }

    /* payment recovered → restore */
    case "payment.recovered": {
      if (profile) {
        await supabase.from("profiles")
          .update({ status: "active", grace_until: null }).eq("id", profile.id);
        await log("grant", "payment recovered");
      }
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

app.get("/api/admin/stats", requireAuth, requireAdmin, async (_req, res) => {
  const monthStart = new Date();
  monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);
  const [{ count: activeUsers }, { count: monthListings }, { data: events }] =
    await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }).eq("status", "active"),
      supabase.from("usage_logs").select("*", { count: "exact", head: true }).gte("created_at", monthStart.toISOString()),
      supabase.from("webhook_events").select("*").order("created_at", { ascending: false }).limit(25),
    ]);
  res.json({ activeUsers, monthListings, recentEvents: events ?? [] });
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
  // bucket is ever enabled, sweep anything older than the 24h ceiling:
  const cutoff = new Date(Date.now() - IMAGE_RETENTION_HOURS * 36e5).toISOString();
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

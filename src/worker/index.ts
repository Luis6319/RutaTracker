import { Hono } from "hono";
import { cors } from "hono/cors";
import { createClient } from "@supabase/supabase-js";

type Env = {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
};

const app = new Hono<{ Bindings: Env; Variables: { supabase: any } }>();

// CORS middleware
app.use(
  "*",
  cors({
    origin: "*", // En producción, restringir a los dominios correctos
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// Global error handler
app.onError((err, c) => {
  console.error("Global Error:", err);
  return c.json({
    success: false,
    error: err.message,
    details: err instanceof Error ? err.stack : String(err)
  }, 500);
});

// Supabase client middleware
app.use("*", async (c, next) => {
  try {
    if (!c.env.SUPABASE_URL || !c.env.SUPABASE_ANON_KEY) {
      throw new Error("Supabase environment variables are missing");
    }

    const supabase = createClient(
      c.env.SUPABASE_URL,
      c.env.SUPABASE_ANON_KEY
    );

    c.set("supabase", supabase);
  } catch (error) {
    console.error("Supabase initialization error:", error);
  }
  await next();
});

// STORES ROUTES
// List stores
app.get("/api/stores", async (c) => {
  const supabase = c.get("supabase");
  const { data, error } = await supabase
    .from("stores")
    .select("*")
    .order("name", { ascending: true });

  if (error) throw error;
  return c.json({ success: true, data });
});

// Create store
app.post("/api/stores", async (c) => {
  const supabase = c.get("supabase");
  const body = await c.req.json();
  const { data, error } = await supabase
    .from("stores")
    .insert([body])
    .select()
    .single();

  if (error) throw error;
  return c.json({ success: true, data });
});

// Update store
app.put("/api/stores/:id", async (c) => {
  const id = c.req.param("id");
  const supabase = c.get("supabase");
  const body = await c.req.json();
  const { data, error } = await supabase
    .from("stores")
    .update(body)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return c.json({ success: true, data });
});

// Delete store
app.delete("/api/stores/:id", async (c) => {
  const id = c.req.param("id");
  const supabase = c.get("supabase");
  const { error } = await supabase
    .from("stores")
    .delete()
    .eq("id", id);

  if (error) throw error;
  return c.json({ success: true });
});

// Basic Health Route
app.get("/api/health", (c) => {
  const supabase = c.get("supabase");
  return c.json({
    status: "ok",
    time: new Date().toISOString(),
    supabase: supabase ? "initialized" : "missing"
  });
});

export default app;


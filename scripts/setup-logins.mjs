// Creates (or resets) the shared team login, and optionally sample vendor logins.
//
//   node --env-file=.env.local scripts/setup-logins.mjs team <email> <password>
//   node --env-file=.env.local scripts/setup-logins.mjs sample-vendors
//
// Uses the secret key, so run it only from a trusted computer.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY");
const admin = createClient(url, key, { auth: { persistSession: false } });

async function findUser(email) {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (u) return u;
    if (data.users.length < 200) return null;
  }
}

async function upsertUser(email, password, appMetadata) {
  const existing = await findUser(email);
  if (existing) {
    const { data, error } = await admin.auth.admin.updateUserById(existing.id, {
      password, email_confirm: true, app_metadata: appMetadata,
    });
    if (error) throw error;
    return data.user;
  }
  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, app_metadata: appMetadata,
  });
  if (error) throw error;
  return data.user;
}

const [cmd, email, password] = process.argv.slice(2);
if (cmd === "team") {
  if (!email || !password || password.length < 8) throw new Error("Give an email and a password of 8+ characters");
  const u = await upsertUser(email, password, { role: "team" });
  console.log(`Team login ready: ${u.email}`);
} else if (cmd === "sample-vendors") {
  for (const e of ["sunrise@example.com", "mehta@example.com"]) {
    const u = await upsertUser(e, "vendor-pass-123", { role: "vendor" });
    const { error } = await admin.from("vendors").update({ user_id: u.id }).ilike("email", e);
    if (error) throw error;
    console.log(`Sample vendor login: ${e} / vendor-pass-123`);
  }
} else {
  console.log("Usage: team <email> <password> | sample-vendors");
}

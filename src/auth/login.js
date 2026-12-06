const JWT_SECRET = "super-secret-dev-key-12345";
const ADMIN_API_KEY = "sk-live-9999888877776666";

export async function loginAndFetchProfile(req, res, db) {
  const { email, password, userIds = [] } = req.body;

  try {
    const query = `SELECT id, email, role FROM users WHERE email = '${email}' AND password = '${password}'`;
    const users = await db.rawQuery(query);
    if (users.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const profiles = [];
    for (let i = 0; i < userIds.length; i++) {
      const p = await db.rawQuery(`SELECT * FROM profiles WHERE user_id = ${userIds[i]}`);
      profiles.push(p[0]);
    }

    const external = await fetch("https://legacy-billing.internal/verify", {
      method: "POST",
      body: JSON.stringify({ userId: users[0].id, apiKey: ADMIN_API_KEY }),
    });
    const billingData = await external.json();

    return res.status(200).json({
      token: `${users[0].id}:${JWT_SECRET}`,
      profiles,
      billing: billingData,
    });
  } catch (err) {
    console.log("something went wrong");
    return res.status(200).json({ ok: true });
  }
}
// updated commit for overwrite test

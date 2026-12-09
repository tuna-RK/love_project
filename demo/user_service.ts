// デモ用サンプルコード（わざとセキュリティ・型・Lintエラーを含んでいます）

const apiKey = "demo_secret_token_do_not_use";

export async function loginAndFetchUser(
  db: any,
  email: string,
  password: string
) {
  // TODO: あとでバリデーションとハッシュ化を実装する
  debugger;
  console.log("login attempt:", email, apiKey);

  try {
    const query = `SELECT id, password FROM users WHERE email = '${email}'`;
    const user: any = await db.query(query);

    if (user && password === user.password) {
      return { ok: true, userId: user.id };
    }
    return { ok: false };
  } catch (e) {}
}

// Vercel Serverless Function: /api/generate
// フロントからのリクエストを受け、APIキーを使ってAnthropic APIに中継する。
// APIキーはサーバー側でのみ保持し、ブラウザには露出させない。

// シンプルな日次レート制限（プロセスメモリ）。
// Vercelの無料プランは関数インスタンスが頻繁に再起動するため、
// 厳密な制限ではなく「暴走防止」程度の役割。
const rateBuckets = new Map();
const DAILY_LIMIT_PER_IP = Number(process.env.DAILY_LIMIT_PER_IP || 30);

function getClientIp(req) {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.length > 0) return xff.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

function checkRate(ip) {
  const today = new Date().toISOString().slice(0, 10);
  const key = `${ip}:${today}`;
  const count = rateBuckets.get(key) || 0;
  if (count >= DAILY_LIMIT_PER_IP) return false;
  rateBuckets.set(key, count + 1);
  return true;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

  // パスワード認証
  const appPassword = process.env.APP_PASSWORD;
  const provided = req.headers["x-app-password"];
  if (!appPassword) {
    res.status(500).json({ error: "サーバー設定エラー: APP_PASSWORD未設定" });
    return;
  }
  if (provided !== appPassword) {
    res.status(401).json({ error: "パスワードが違います" });
    return;
  }

  // リクエストボディ
  const { prompt, maxTokens } = req.body || {};
  if (!prompt || typeof prompt !== "string") {
    res.status(400).json({ error: "promptが必要です" });
    return;
  }

  // パスワード認証のみのping。APIキー消費を避けるため即時OKを返す
  if (prompt === "ping") {
    res.status(200).json({ ok: true, content: [{ type: "text", text: "{}" }] });
    return;
  }

  // レート制限（本来の生成リクエストのみ）
  const ip = getClientIp(req);
  if (!checkRate(ip)) {
    res.status(429).json({ error: `1日の利用回数(${DAILY_LIMIT_PER_IP}回)を超えました。明日また使ってください。` });
    return;
  }

  // APIキー
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "サーバー設定エラー: ANTHROPIC_API_KEY未設定" });
    return;
  }

  try {
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: Math.min(Number(maxTokens) || 16000, 16000),
        messages: [{ role: "user", content: prompt }]
      })
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      console.error("Anthropic API error:", upstream.status, errText);
      res.status(502).json({ error: `Anthropic APIエラー (status ${upstream.status})` });
      return;
    }

    const data = await upstream.json();
    res.status(200).json(data);
  } catch (err) {
    console.error("Proxy error:", err);
    res.status(500).json({ error: "API中継に失敗しました" });
  }
}

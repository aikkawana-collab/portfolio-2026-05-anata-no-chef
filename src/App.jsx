import { useState, useEffect } from "react";
import { ChefHat, ShoppingCart, Calendar, ChevronRight, ChevronLeft, Loader2, Clock, Users, Sparkles, RefreshCw, Check, AlertCircle, Utensils, Plus, Minus, Heart, Star, Copy, Leaf, Lock } from "lucide-react";

const TOTAL_QUESTIONS = 8;

function PasswordGate({ onUnlock }) {
  const [input, setInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setChecking(true);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-app-password": input.trim() },
        body: JSON.stringify({ prompt: "ping", maxTokens: 16 })
      });
      if (res.status === 401) {
        setError("パスワードが違います");
        return;
      }
      localStorage.setItem("app_password", input.trim());
      onUnlock();
    } catch (err) {
      setError("サーバーに接続できません");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 flex items-center justify-center p-4">
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-xl shadow-orange-200/40 border border-white p-8 max-w-sm w-full">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400 to-amber-500 shadow-lg shadow-orange-300/50 mb-3">
            <Lock className="w-7 h-7 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
            あなたのシェフ
          </h1>
          <p className="text-xs text-gray-500 mt-1">合言葉を入力してください</p>
        </div>
        <form onSubmit={submit}>
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="合言葉"
            autoFocus
            className="w-full p-3 border-2 border-gray-200 rounded-2xl focus:border-orange-500 focus:outline-none mb-3"
          />
          {error && (
            <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={checking || !input.trim()}
            className="w-full py-3 px-6 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-2xl shadow-lg shadow-orange-300/50 flex items-center justify-center gap-2"
          >
            {checking ? <><Loader2 className="w-4 h-4 animate-spin" />確認中...</> : "入る"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [unlocked, setUnlocked] = useState(() => !!localStorage.getItem("app_password"));
  if (!unlocked) return <PasswordGate onUnlock={() => setUnlocked(true)} />;
  return <MenuPlannerApp />;
}

function MenuPlannerApp() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({
    genres: [],
    dislikes: [],
    dislikesOther: "",
    people: 2,
    days: 5,
    dishCount: 2,
    cookTime: "普通",
    style: "おまかせ",
    skill: "",
    healthOptions: []
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("menu");
  const [expandedRecipe, setExpandedRecipe] = useState(0);
  const [checkedItems, setCheckedItems] = useState({});
  const [reviews, setReviews] = useState({});
  const [favorites, setFavorites] = useState([]);
  const [rerollingIdx, setRerollingIdx] = useState(null);
  const [rerollError, setRerollError] = useState(null);
  const [copySuccess, setCopySuccess] = useState(false);

  const genres = [
    { id: "和食", emoji: "🍱" },
    { id: "洋食", emoji: "🍝" },
    { id: "中華", emoji: "🥟" },
    { id: "韓国料理", emoji: "🌶️" },
    { id: "エスニック", emoji: "🍛" },
    { id: "イタリアン", emoji: "🍕" }
  ];

  const commonDislikes = [
    { id: "卵", emoji: "🥚" }, { id: "乳製品", emoji: "🥛" },
    { id: "小麦", emoji: "🌾" }, { id: "えび・かに", emoji: "🦐" },
    { id: "そば", emoji: "🍜" }, { id: "ピーナッツ", emoji: "🥜" },
    { id: "ピーマン", emoji: "🫑" }, { id: "セロリ", emoji: "🥬" },
    { id: "パクチー", emoji: "🌿" }, { id: "きのこ類", emoji: "🍄" },
    { id: "納豆", emoji: "🫘" }, { id: "辛いもの", emoji: "🌶️" }
  ];

  const skillLevels = [
    { id: "初心者", desc: "簡単な料理が中心。手順少なめ", emoji: "🌱" },
    { id: "中級", desc: "少し凝った料理もOK", emoji: "🔥" },
    { id: "上級", desc: "本格的な料理にも挑戦", emoji: "👨‍🍳" }
  ];

  const dishOptions = [
    { count: 1, label: "1品", desc: "メインのみ", emoji: "🍛" },
    { count: 2, label: "2品", desc: "メイン＋副菜", emoji: "🍱" },
    { count: 3, label: "3品", desc: "メイン＋副菜＋汁物", emoji: "🍲" }
  ];

  const cookTimeOptions = [
    { id: "サクッと", desc: "20〜30分で完成", emoji: "⚡" },
    { id: "普通", desc: "30〜45分くらい", emoji: "🕐" },
    { id: "じっくり", desc: "60分以上OK", emoji: "⏳" }
  ];

  const styleOptions = [
    { id: "おまかせ", desc: "シェフにすべて任せる", emoji: "✨" },
    { id: "丼物・麺類中心", desc: "1品で完結する料理多め", emoji: "🍜" },
    { id: "ワンプレート", desc: "1つの皿で完結", emoji: "🍽️" },
    { id: "鍋・煮込み多め", desc: "鍋や煮込み料理を優先", emoji: "🍲" },
    { id: "作り置き向き", desc: "翌日も美味しい料理", emoji: "🥡" }
  ];

  const healthOptions = [
    { id: "糖質オフ", desc: "ご飯・麺・砂糖控えめ", emoji: "🥗" },
    { id: "塩分控えめ", desc: "減塩を意識", emoji: "🧂" },
    { id: "高たんぱく", desc: "肉・魚・大豆中心", emoji: "💪" },
    { id: "低カロリー", desc: "ヘルシーな食材選び", emoji: "🍃" }
  ];

  const sanitizeKey = (name) => `review:${name.replace(/[\s\/\\'"]/g, "_")}`;

  useEffect(() => {
    try {
      const allReviews = {};
      const favs = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith("review:")) continue;
        try {
          const raw = localStorage.getItem(key);
          if (!raw) continue;
          const data = JSON.parse(raw);
          const name = key.replace("review:", "").replace(/_/g, " ");
          allReviews[data.originalName || name] = data;
          if (data.favorited) favs.push({ name: data.originalName || name, ...data });
        } catch (e) {}
      }
      setReviews(allReviews);
      setFavorites(favs.sort((a, b) => (b.lastUpdated || 0) - (a.lastUpdated || 0)));
    } catch (e) {}
  }, []);

  const saveReview = (name, updates) => {
    const current = reviews[name] || { rating: 0, favorited: false };
    const updated = { ...current, ...updates, originalName: name, lastUpdated: Date.now() };
    setReviews(prev => ({ ...prev, [name]: updated }));
    try {
      localStorage.setItem(sanitizeKey(name), JSON.stringify(updated));
      setFavorites(prev => {
        const filtered = prev.filter(f => f.name !== name);
        if (updated.favorited) return [{ name, ...updated }, ...filtered];
        return filtered;
      });
    } catch (e) { console.error("Save failed:", e); }
  };

  const jumpToRecipe = (idx) => {
    if (idx < 0 || !result) return;
    setActiveTab("recipe");
    setExpandedRecipe(idx);
    setTimeout(() => {
      const el = document.getElementById(`recipe-${idx}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
  };

  const toggleGenre = (g) => setAnswers(p => ({ ...p, genres: p.genres.includes(g) ? p.genres.filter(x => x !== g) : [...p.genres, g] }));
  const toggleDislike = (d) => setAnswers(p => ({ ...p, dislikes: p.dislikes.includes(d) ? p.dislikes.filter(x => x !== d) : [...p.dislikes, d] }));
  const toggleHealth = (h) => setAnswers(p => ({ ...p, healthOptions: p.healthOptions.includes(h) ? p.healthOptions.filter(x => x !== h) : [...p.healthOptions, h] }));

  const callClaude = async (prompt, maxTokens = 16000) => {
    const password = localStorage.getItem("app_password") || "";
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-app-password": password
      },
      body: JSON.stringify({ prompt, maxTokens })
    });
    if (response.status === 401) {
      localStorage.removeItem("app_password");
      window.location.reload();
      throw new Error("パスワードが違います");
    }
    if (!response.ok) {
      let msg = "APIエラー";
      try { const j = await response.json(); if (j.error) msg = j.error; } catch (e) {}
      throw new Error(msg);
    }
    const data = await response.json();
    const text = data.content.filter(i => i.type === "text").map(i => i.text).join("\n");
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("レスポンスの解析に失敗");
    return JSON.parse(match[0]);
  };

  const generateMenu = async () => {
    setError(null);
    setStep(9);

    const dishDescription = answers.dishCount === 1 
      ? "メイン1品" 
      : answers.dishCount === 2 
      ? "メイン1品＋副菜1品" 
      : "メイン1品＋副菜1品＋汁物1品";

    const allDislikes = [...answers.dislikes, answers.dislikesOther]
      .filter(Boolean)
      .join("、") || "特になし";

    const healthSection = answers.healthOptions.length > 0
      ? `\n- 健康配慮: ${answers.healthOptions.join("、")}(これらの観点を必ず守る)`
      : "";

    const prompt = `あなたはプロの料理プランナーです。以下の条件で${answers.days}日分の夕食献立を作成してください。

【条件】
- 好きなジャンル: ${answers.genres.join("、")}
- 食べられないもの・アレルギー: ${allDislikes}
- 人数: ${answers.people}人分
- 日数: ${answers.days}日分
- 1日の品数: ${answers.dishCount}品(${dishDescription})
- 調理時間: ${answers.cookTime}(${answers.cookTime === "サクッと" ? "1食20〜30分以内" : answers.cookTime === "普通" ? "1食30〜45分目安" : "1食60分以上OK"})
- 料理スタイル: ${answers.style}${answers.style !== "おまかせ" ? "(このスタイルを反映)" : ""}
- 料理スキル: ${answers.skill}${healthSection}

【ルール】
- 各日に必ず${answers.dishCount}品の料理を作成
- typeは「メイン」「副菜」「汁物」のいずれか
- スキルレベルに応じて手順の難易度を調整(初心者は手順5〜6個、上級は8〜10個程度)
- 調理時間の条件を必ず守る(timeフィールドに反映)
- アレルギー/食べられないものは絶対に使わない
${answers.healthOptions.includes("糖質オフ") ? "- 糖質オフ: 白米・麺類・砂糖を控え、野菜・たんぱく質中心。代替食材も活用\n" : ""}${answers.healthOptions.includes("塩分控えめ") ? "- 塩分控えめ: 出汁・酸味・香味野菜・スパイスで風味付けし、塩・醤油・味噌を控える\n" : ""}${answers.healthOptions.includes("高たんぱく") ? "- 高たんぱく: 肉・魚・卵・大豆製品を意識的に多めに\n" : ""}${answers.healthOptions.includes("低カロリー") ? "- 低カロリー: 油控えめ、蒸す・茹でる・グリル中心。低脂質食材を活用\n" : ""}- 買い物リストは全レシピの食材を集計し、同じ食材は1つにまとめて合計分量で記載
- nutritionTagsは各料理に1〜2個。次から選ぶ:「野菜たっぷり」「高たんぱく」「低カロリー」「ボリューム」「さっぱり」「スタミナ」「ヘルシー」「食物繊維豊富」「低脂質」「バランス良し」「糖質オフ」「減塩」
- weekSummaryは今週の献立の特徴を40字程度で
- 必ず以下のJSON形式のみで回答。前置き・説明・コードブロック記号は一切不要。

{
  "weekSummary": "今週の特徴を40字程度",
  "menus": [{"day": 1, "dishes": [{"type": "メイン", "name": "料理名", "description": "30字程度の説明", "time": 30, "genre": "和食", "nutritionTags": ["野菜たっぷり", "高たんぱく"]}]}],
  "recipes": [{"day": 1, "type": "メイン", "name": "料理名", "servings": ${answers.people}, "ingredients": [{"name": "材料名", "amount": "分量"}], "steps": ["手順1", "手順2"], "tips": "ちょっとしたコツ"}],
  "shoppingList": {"野菜・果物": [{"name": "玉ねぎ", "amount": "2個"}], "肉・魚": [], "調味料・乾物": [], "その他": []}
}`;

    try {
      const parsed = await callClaude(prompt);
      setResult(parsed);
      setStep(10);
    } catch (err) {
      console.error(err);
      setError(err.message ? `献立の生成に失敗しました: ${err.message}` : "献立の生成に失敗しました。もう一度お試しください。");
      setStep(8);
    }
  };

  const rerollRecipe = async (idx) => {
    if (!result || rerollingIdx !== null) return;
    setRerollingIdx(idx);
    setRerollError(null);

    const target = result.recipes[idx];
    const otherRecipes = result.recipes.filter((_, i) => i !== idx);

    const allDislikes = [...answers.dislikes, answers.dislikesOther]
      .filter(Boolean)
      .join("、") || "特になし";

    const healthSection = answers.healthOptions.length > 0
      ? `\n- 健康配慮: ${answers.healthOptions.join("、")}`
      : "";

    const prompt = `以下の献立から1品だけ別の料理に変更してください。

【変更対象】
${target.day}日目の「${target.type}」: 現在「${target.name}」

【他の既存料理(これらと重複しない料理を提案)】
${otherRecipes.map(r => `${r.day}日目-${r.type}: ${r.name}`).join("\n")}

【条件】
- 好きなジャンル: ${answers.genres.join("、")}
- 食べられないもの・アレルギー: ${allDislikes}(絶対に使わない)
- 人数: ${answers.people}人分
- 調理時間: ${answers.cookTime}
- 料理スタイル: ${answers.style}
- 料理スキル: ${answers.skill}${healthSection}
- カテゴリ: 「${target.type}」を維持

【他レシピの材料(買い物リスト再計算用)】
${otherRecipes.map(r => `■${r.name}: ${r.ingredients.map(i => `${i.name} ${i.amount}`).join("、")}`).join("\n")}

【ルール】
- nutritionTagsは1〜2個。次から選ぶ:「野菜たっぷり」「高たんぱく」「低カロリー」「ボリューム」「さっぱり」「スタミナ」「ヘルシー」「食物繊維豊富」「低脂質」「バランス良し」「糖質オフ」「減塩」
- 買い物リストは新レシピ＋他レシピの全食材を集計した完全版
- JSON形式のみで回答。前置きやコードブロック記号は不要。

{
  "newDish": {"type": "${target.type}", "name": "新料理名", "description": "30字説明", "time": 30, "genre": "和食", "nutritionTags": ["..."]},
  "newRecipe": {"day": ${target.day}, "type": "${target.type}", "name": "新料理名", "servings": ${answers.people}, "ingredients": [{"name": "...", "amount": "..."}], "steps": ["..."], "tips": "..."},
  "shoppingList": {"野菜・果物": [], "肉・魚": [], "調味料・乾物": [], "その他": []}
}`;

    try {
      const parsed = await callClaude(prompt, 8000);
      
      const newMenus = result.menus.map(m => {
        if (m.day !== target.day) return m;
        return {
          ...m,
          dishes: m.dishes.map(d => 
            d.type === target.type && d.name === target.name ? parsed.newDish : d
          )
        };
      });

      const newRecipes = [...result.recipes];
      newRecipes[idx] = parsed.newRecipe;

      setResult({
        ...result,
        menus: newMenus,
        recipes: newRecipes,
        shoppingList: parsed.shoppingList
      });
      setCheckedItems({});
    } catch (err) {
      console.error(err);
      setRerollError(err.message ? `リロールに失敗しました: ${err.message}` : "リロールに失敗しました。もう一度お試しください。");
    } finally {
      setRerollingIdx(null);
    }
  };

  const copyShoppingList = async () => {
    if (!result) return;
    const sections = Object.entries(result.shoppingList)
      .filter(([_, items]) => items && items.length > 0)
      .map(([cat, items]) => 
        `◆ ${cat}\n${items.map(i => `・${i.name} ${i.amount}`).join("\n")}`
      )
      .join("\n\n");
    const fullText = `【買い物リスト】 ${answers.days}日分・${answers.people}人分\n\n${sections}\n\n— あなたのシェフ`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (e) {
      console.error("Copy failed:", e);
    }
  };

  const reset = () => {
    setStep(0);
    setAnswers({ genres: [], dislikes: [], dislikesOther: "", people: 2, days: 5, dishCount: 2, cookTime: "普通", style: "おまかせ", skill: "", healthOptions: [] });
    setResult(null);
    setError(null);
    setCheckedItems({});
    setExpandedRecipe(0);
    setActiveTab("menu");
    setRerollingIdx(null);
    setRerollError(null);
    setCopySuccess(false);
  };

  const canProceed = () => {
    if (step === 1) return answers.genres.length > 0;
    if (step === 6) return answers.cookTime !== "";
    if (step === 7) return answers.style !== "";
    if (step === 8) return answers.skill !== "";
    return true;
  };

  const next = () => {
    if (step === TOTAL_QUESTIONS) generateMenu();
    else setStep(s => s + 1);
  };

  const back = () => setStep(s => Math.max(0, s - 1));
  const hasDislikes = answers.dislikes.length > 0 || answers.dislikesOther.trim().length > 0;

  // Shared styles
  const cardClass = "bg-white/90 backdrop-blur-sm rounded-3xl shadow-xl shadow-orange-200/40 border border-white";
  const primaryBtnClass = "bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold rounded-2xl transition-all shadow-lg shadow-orange-300/50 hover:shadow-xl hover:shadow-orange-300/60 hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2";
  const selectedRing = "border-orange-500 bg-gradient-to-br from-orange-50 to-amber-50 shadow-md shadow-orange-200/40";

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-4 relative overflow-hidden">
      <div className="absolute top-20 -left-20 w-72 h-72 bg-orange-300 rounded-full opacity-20 blur-3xl pointer-events-none"></div>
      <div className="absolute top-1/2 -right-20 w-96 h-96 bg-amber-300 rounded-full opacity-20 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-20 left-1/4 w-64 h-64 bg-rose-200 rounded-full opacity-20 blur-3xl pointer-events-none"></div>

      <div className="max-w-2xl mx-auto py-6 relative">
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400 to-amber-500 shadow-lg shadow-orange-300/50 mb-2.5 transform hover:rotate-6 transition-transform">
            <ChefHat className="w-8 h-8 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            <span className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 bg-clip-text text-transparent">
              あなたのシェフ
            </span>
          </h1>
          <div className="flex items-center justify-center gap-1.5 mt-1">
            <Sparkles className="w-3 h-3 text-amber-500" />
            <p className="text-xs text-gray-500 font-medium">AIが今週の献立をご提案</p>
            <Sparkles className="w-3 h-3 text-amber-500" />
          </div>
        </div>

        {step >= 1 && step <= TOTAL_QUESTIONS && (
          <div className="mb-6">
            <div className="flex justify-between text-xs text-gray-500 mb-1.5 font-medium">
              <span>質問 {step} / {TOTAL_QUESTIONS}</span>
              <span>{Math.round((step / TOTAL_QUESTIONS) * 100)}%</span>
            </div>
            <div className="h-2 bg-white/60 backdrop-blur-sm rounded-full overflow-hidden shadow-inner">
              <div 
                className="h-full bg-gradient-to-r from-orange-400 to-amber-500 transition-all duration-500 shadow-sm"
                style={{ width: `${(step / TOTAL_QUESTIONS) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Step 0: Welcome */}
        {step === 0 && (
          <div className={`${cardClass} p-8 text-center`}>
            <div className="relative inline-block mb-5">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-300 to-amber-300 blur-2xl opacity-60 scale-125"></div>
              <div className="relative text-7xl">🍳</div>
            </div>
            <h2 className="text-3xl font-extrabold text-gray-800 mb-3 tracking-tight leading-tight">
              今週のご飯、<br />
              <span className="bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                ぜんぶ任せて。
              </span>
            </h2>
            <p className="text-gray-600 mb-6 leading-relaxed text-sm">
              {TOTAL_QUESTIONS}つの簡単な質問に答えるだけで、<br />
              数日分の献立・レシピ・買い物リストが完成。
            </p>

            <div className="grid grid-cols-3 gap-2.5 mb-7">
              {[
                { icon: Calendar, label: "献立", color: "from-orange-100 to-orange-50 text-orange-600" },
                { icon: Utensils, label: "レシピ", color: "from-amber-100 to-amber-50 text-amber-600" },
                { icon: ShoppingCart, label: "買い物", color: "from-rose-100 to-rose-50 text-rose-600" }
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className={`flex flex-col items-center gap-1.5 py-3 rounded-2xl bg-gradient-to-br ${item.color} border border-white`}>
                    <Icon className="w-5 h-5" strokeWidth={2.2} />
                    <span className="text-xs font-bold">{item.label}</span>
                  </div>
                );
              })}
            </div>

            {favorites.length > 0 && (
              <div className="mb-5 p-3 bg-gradient-to-r from-rose-50 to-orange-50 border border-rose-200 rounded-2xl flex items-center justify-center gap-2 text-sm text-rose-700">
                <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                <span className="font-medium">お気に入り {favorites.length}件保存中</span>
              </div>
            )}

            <button onClick={() => setStep(1)} className={`${primaryBtnClass} w-full py-4 px-6`}>
              <Sparkles className="w-5 h-5" />
              はじめる
            </button>
          </div>
        )}

        {/* Step 1: Genres */}
        {step === 1 && (
          <div className={`${cardClass} p-6`}>
            <h2 className="text-xl font-bold text-gray-800 mb-2">好きな料理ジャンルは?</h2>
            <p className="text-sm text-gray-500 mb-5">複数選択OK</p>
            <div className="grid grid-cols-2 gap-3">
              {genres.map(g => (
                <button key={g.id} onClick={() => toggleGenre(g.id)}
                  className={`p-4 rounded-2xl border-2 transition-all flex items-center gap-3 ${
                    answers.genres.includes(g.id) ? selectedRing : "border-gray-200 bg-white hover:border-orange-200"
                  }`}>
                  <span className="text-2xl">{g.emoji}</span>
                  <span className="font-medium text-gray-700">{g.id}</span>
                  {answers.genres.includes(g.id) && <Check className="w-4 h-4 text-orange-500 ml-auto" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Dislikes */}
        {step === 2 && (
          <div className={`${cardClass} p-6`}>
            <h2 className="text-xl font-bold text-gray-800 mb-2">食べられないものはありますか?</h2>
            <p className="text-sm text-gray-500 mb-4">アレルギーや苦手な食材をタップ(複数選択OK)</p>
            <div className="grid grid-cols-3 gap-2 mb-5">
              {commonDislikes.map(d => {
                const selected = answers.dislikes.includes(d.id);
                return (
                  <button key={d.id} onClick={() => toggleDislike(d.id)}
                    className={`relative p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-1 ${
                      selected ? selectedRing : "border-gray-200 bg-white hover:border-orange-200"
                    }`}>
                    {selected && (
                      <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-orange-500 flex items-center justify-center shadow-md">
                        <Check className="w-3 h-3 text-white" />
                      </div>
                    )}
                    <span className="text-2xl">{d.emoji}</span>
                    <span className="text-xs font-medium text-gray-700 text-center leading-tight">{d.id}</span>
                  </button>
                );
              })}
            </div>
            <div className="border-t border-gray-100 pt-4">
              <label className="text-sm font-bold text-gray-700 mb-2 block">その他(自由入力)</label>
              <p className="text-xs text-gray-500 mb-2">上にないものを記入してください</p>
              <textarea value={answers.dislikesOther}
                onChange={(e) => setAnswers(p => ({ ...p, dislikesOther: e.target.value }))}
                placeholder="例: ゴーヤ、酢の物、レバー..."
                className="w-full p-3 border-2 border-gray-200 rounded-2xl focus:border-orange-500 focus:outline-none resize-none h-20 text-sm"
              />
            </div>
            {hasDislikes && (
              <button onClick={() => setAnswers(p => ({ ...p, dislikes: [], dislikesOther: "" }))}
                className="mt-3 text-sm text-orange-600 hover:underline font-medium">すべてクリア</button>
            )}
            {!hasDislikes && (
              <p className="mt-3 text-xs text-gray-400 text-center">特になければそのまま「次へ」をタップしてください</p>
            )}
          </div>
        )}

        {/* Step 3: People */}
        {step === 3 && (
          <div className={`${cardClass} p-6`}>
            <h2 className="text-xl font-bold text-gray-800 mb-2">何人分のレシピが必要?</h2>
            <p className="text-sm text-gray-500 mb-8">人数を選んでください</p>
            <div className="flex items-center justify-center gap-6">
              <button onClick={() => setAnswers(p => ({ ...p, people: Math.max(1, p.people - 1) }))}
                className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-100 to-amber-100 hover:from-orange-200 hover:to-amber-200 flex items-center justify-center transition-all shadow-md shadow-orange-200/50 active:scale-95">
                <Minus className="w-5 h-5 text-orange-600" />
              </button>
              <div className="text-center min-w-[100px]">
                <div className="text-6xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">{answers.people}</div>
                <div className="text-sm text-gray-500 mt-1 font-medium">人分</div>
              </div>
              <button onClick={() => setAnswers(p => ({ ...p, people: Math.min(6, p.people + 1) }))}
                className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-100 to-amber-100 hover:from-orange-200 hover:to-amber-200 flex items-center justify-center transition-all shadow-md shadow-orange-200/50 active:scale-95">
                <Plus className="w-5 h-5 text-orange-600" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Days */}
        {step === 4 && (
          <div className={`${cardClass} p-6`}>
            <h2 className="text-xl font-bold text-gray-800 mb-2">何日分の献立にしますか?</h2>
            <p className="text-sm text-gray-500 mb-5">日数を選んでください</p>
            <div className="grid grid-cols-3 gap-3">
              {[3, 5, 7].map(d => (
                <button key={d} onClick={() => setAnswers(p => ({ ...p, days: d }))}
                  className={`p-5 rounded-2xl border-2 transition-all ${
                    answers.days === d ? selectedRing : "border-gray-200 bg-white hover:border-orange-200"
                  }`}>
                  <div className={`text-3xl font-extrabold ${answers.days === d ? "bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent" : "text-gray-800"}`}>{d}</div>
                  <div className="text-xs text-gray-500 mt-1 font-medium">日分</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 5: Dish count */}
        {step === 5 && (
          <div className={`${cardClass} p-6`}>
            <h2 className="text-xl font-bold text-gray-800 mb-2">1日に何品作りますか?</h2>
            <p className="text-sm text-gray-500 mb-5">品数を選んでください</p>
            <div className="space-y-3">
              {dishOptions.map(d => (
                <button key={d.count} onClick={() => setAnswers(p => ({ ...p, dishCount: d.count }))}
                  className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center gap-4 text-left ${
                    answers.dishCount === d.count ? selectedRing : "border-gray-200 bg-white hover:border-orange-200"
                  }`}>
                  <span className="text-3xl">{d.emoji}</span>
                  <div className="flex-1">
                    <div className="font-bold text-gray-800">{d.label}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{d.desc}</div>
                  </div>
                  {answers.dishCount === d.count && <Check className="w-5 h-5 text-orange-500" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 6: Cook time */}
        {step === 6 && (
          <div className={`${cardClass} p-6`}>
            <h2 className="text-xl font-bold text-gray-800 mb-2">どのくらい料理に時間をかけられますか?</h2>
            <p className="text-sm text-gray-500 mb-5">1食あたりの目安時間</p>
            <div className="space-y-3">
              {cookTimeOptions.map(t => (
                <button key={t.id} onClick={() => setAnswers(p => ({ ...p, cookTime: t.id }))}
                  className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center gap-4 text-left ${
                    answers.cookTime === t.id ? selectedRing : "border-gray-200 bg-white hover:border-orange-200"
                  }`}>
                  <span className="text-3xl">{t.emoji}</span>
                  <div className="flex-1">
                    <div className="font-bold text-gray-800">{t.id}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{t.desc}</div>
                  </div>
                  {answers.cookTime === t.id && <Check className="w-5 h-5 text-orange-500" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 7: Style */}
        {step === 7 && (
          <div className={`${cardClass} p-6`}>
            <h2 className="text-xl font-bold text-gray-800 mb-2">どんな料理スタイルがいい?</h2>
            <p className="text-sm text-gray-500 mb-5">気分や生活に合わせて選んでください</p>
            <div className="space-y-3">
              {styleOptions.map(s => (
                <button key={s.id} onClick={() => setAnswers(p => ({ ...p, style: s.id }))}
                  className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center gap-4 text-left ${
                    answers.style === s.id ? selectedRing : "border-gray-200 bg-white hover:border-orange-200"
                  }`}>
                  <span className="text-3xl">{s.emoji}</span>
                  <div className="flex-1">
                    <div className="font-bold text-gray-800">{s.id}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{s.desc}</div>
                  </div>
                  {answers.style === s.id && <Check className="w-5 h-5 text-orange-500" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 8: Skill */}
        {step === 8 && (
          <div className={`${cardClass} p-6`}>
            <h2 className="text-xl font-bold text-gray-800 mb-2">料理スキルはどのくらい?</h2>
            <p className="text-sm text-gray-500 mb-5">難易度を調整します</p>
            <div className="space-y-3 mb-5">
              {skillLevels.map(s => (
                <button key={s.id} onClick={() => setAnswers(p => ({ ...p, skill: s.id }))}
                  className={`w-full p-4 rounded-2xl border-2 transition-all flex items-center gap-4 text-left ${
                    answers.skill === s.id ? selectedRing : "border-gray-200 bg-white hover:border-orange-200"
                  }`}>
                  <span className="text-3xl">{s.emoji}</span>
                  <div className="flex-1">
                    <div className="font-bold text-gray-800">{s.id}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{s.desc}</div>
                  </div>
                  {answers.skill === s.id && <Check className="w-5 h-5 text-orange-500" />}
                </button>
              ))}
            </div>

            {/* Health mode (optional) */}
            <div className="border-t border-gray-100 pt-5">
              <div className="flex items-center gap-2 mb-1">
                <Leaf className="w-4 h-4 text-green-600" />
                <h3 className="font-bold text-gray-800 text-sm">健康モード(任意)</h3>
              </div>
              <p className="text-xs text-gray-500 mb-3">気になる項目があればタップ(複数選択OK)</p>
              <div className="grid grid-cols-2 gap-2">
                {healthOptions.map(h => {
                  const selected = answers.healthOptions.includes(h.id);
                  return (
                    <button key={h.id} onClick={() => toggleHealth(h.id)}
                      className={`relative p-3 rounded-2xl border-2 transition-all text-left ${
                        selected ? "border-green-500 bg-gradient-to-br from-green-50 to-emerald-50 shadow-md shadow-green-200/40" : "border-gray-200 bg-white hover:border-green-200"
                      }`}>
                      {selected && (
                        <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-green-500 flex items-center justify-center shadow-md">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{h.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-gray-800 text-sm">{h.id}</div>
                          <div className="text-xs text-gray-500 mt-0.5 leading-tight">{h.desc}</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-2 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}
          </div>
        )}

        {/* Step 9: Loading */}
        {step === 9 && (
          <div className={`${cardClass} p-12 text-center`}>
            <div className="relative inline-block mb-6">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-300 to-amber-300 blur-2xl opacity-50 scale-150 animate-pulse"></div>
              <div className="relative text-6xl animate-bounce">🍳</div>
            </div>
            <Loader2 className="w-10 h-10 text-orange-500 animate-spin mx-auto mb-4" />
            <h2 className="text-lg font-bold text-gray-800 mb-2">献立を考えています...</h2>
            <p className="text-sm text-gray-500">シェフが腕によりをかけて作成中(1〜2分かかります)</p>
          </div>
        )}

        {/* Step 10: Results */}
        {step === 10 && result && (
          <div>
            <div className={`${cardClass} overflow-hidden mb-4`}>
              <div className="grid grid-cols-4">
                {[
                  { id: "menu", label: "献立", icon: Calendar },
                  { id: "recipe", label: "レシピ", icon: Utensils },
                  { id: "shopping", label: "買い物", icon: ShoppingCart },
                  { id: "favorites", label: "お気に入り", icon: Heart }
                ].map(t => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button key={t.id} onClick={() => setActiveTab(t.id)}
                      className={`py-4 px-1 flex flex-col items-center gap-1 transition-all ${
                        active ? "bg-gradient-to-br from-orange-500 to-amber-500 text-white" : "bg-transparent text-gray-600 hover:bg-orange-50"
                      }`}>
                      <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 2} />
                      <span className="text-xs font-bold">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-amber-50/90 backdrop-blur-sm border border-amber-200 rounded-2xl p-3 mb-4 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-900 leading-relaxed">
                <span className="font-bold">AIは間違うことがあります。</span>レシピの分量・手順・調理時間などに誤りがある場合があります。実際に調理する前に内容をご確認ください。
              </p>
            </div>

            {/* Menu tab */}
            {activeTab === "menu" && (
              <div className={`${cardClass} p-6`}>
                <h2 className="text-xl font-bold text-gray-800 mb-1">今週の献立 🍽️</h2>
                <p className="text-sm text-gray-500 mb-2">
                  {answers.people}人分 × {answers.days}日分 × {answers.dishCount}品
                </p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  <span className="text-xs px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full font-medium">{answers.cookTime}</span>
                  {answers.style !== "おまかせ" && (
                    <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium">{answers.style}</span>
                  )}
                  {answers.healthOptions.map(h => (
                    <span key={h} className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full font-medium flex items-center gap-1">
                      <Leaf className="w-3 h-3" />{h}
                    </span>
                  ))}
                </div>

                {result.weekSummary && (
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-3 mb-5">
                    <div className="text-xs font-bold text-green-700 mb-1">📊 今週のバランス</div>
                    <p className="text-sm text-green-900 leading-relaxed">{result.weekSummary}</p>
                  </div>
                )}

                <div className="space-y-4">
                  {result.menus.map((m, i) => (
                    <div key={i} className="border border-gray-200 rounded-2xl p-4 bg-gradient-to-br from-white to-orange-50/30">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center text-sm font-bold shadow-md shadow-orange-300/50">
                          {m.day}
                        </div>
                        <span className="text-sm font-bold text-gray-700">{m.day}日目</span>
                      </div>
                      <div className="space-y-2 ml-10">
                        {(m.dishes || [m]).map((d, j) => {
                          const recipeIdx = result.recipes.findIndex(r => r.day === m.day && r.name === d.name);
                          return (
                            <button key={j} onClick={() => jumpToRecipe(recipeIdx)}
                              className="w-full flex items-start gap-2 text-left p-2 -mx-2 rounded-xl hover:bg-orange-100/50 active:bg-orange-100 transition-colors group">
                              <span className="text-xs px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full flex-shrink-0 mt-0.5 font-medium">
                                {d.type || "メイン"}
                              </span>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h4 className="font-bold text-gray-800">{d.name}</h4>
                                  {reviews[d.name]?.favorited && (
                                    <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 flex-shrink-0" />
                                  )}
                                </div>
                                <p className="text-xs text-gray-600 mt-0.5">{d.description}</p>
                                {d.nutritionTags && d.nutritionTags.length > 0 && (
                                  <div className="flex gap-1 mt-1.5 flex-wrap">
                                    {d.nutritionTags.map((tag, k) => (
                                      <span key={k} className="text-xs px-1.5 py-0.5 bg-green-50 text-green-700 rounded-full border border-green-200 font-medium">
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                <div className="flex items-center gap-1 text-xs text-gray-500 mt-1.5">
                                  <Clock className="w-3 h-3" />
                                  <span>約{d.time}分</span>
                                  <span className="ml-auto text-orange-600 font-medium opacity-60 group-hover:opacity-100 transition-opacity">レシピを見る</span>
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-orange-500 transition-colors mt-1 flex-shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recipe tab */}
            {activeTab === "recipe" && (
              <div className="space-y-3">
                {result.recipes.map((r, i) => {
                  const rev = reviews[r.name] || { rating: 0, favorited: false };
                  const isRerolling = rerollingIdx === i;
                  return (
                    <div key={i} id={`recipe-${i}`} className={`${cardClass} overflow-hidden scroll-mt-4 transition-opacity ${isRerolling ? "opacity-60" : ""}`}>
                      <button onClick={() => setExpandedRecipe(expandedRecipe === i ? -1 : i)}
                        className="w-full p-5 flex items-center justify-between hover:bg-orange-50/50 transition-colors"
                        disabled={isRerolling}>
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center text-sm font-bold flex-shrink-0 shadow-md shadow-orange-300/50">
                            {r.day}
                          </div>
                          <div className="text-left flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                              <span className="text-xs px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full font-medium">
                                {r.type || "メイン"}
                              </span>
                              {rev.favorited && <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />}
                              {rev.rating > 0 && (
                                <div className="flex gap-0.5">
                                  {[1,2,3,4,5].map(s => (
                                    <Star key={s} className={`w-3 h-3 ${rev.rating >= s ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}`} />
                                  ))}
                                </div>
                              )}
                            </div>
                            <h3 className="font-bold text-gray-800 truncate">{r.name}</h3>
                          </div>
                        </div>
                        <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform flex-shrink-0 ml-2 ${expandedRecipe === i ? "rotate-90" : ""}`} />
                      </button>
                      {expandedRecipe === i && (
                        <div className="px-5 pb-5 border-t border-gray-100">
                          <div className="mt-4">
                            <div className="flex items-center gap-1 text-sm text-gray-500 mb-3">
                              <Users className="w-4 h-4" />
                              <span>{r.servings}人分</span>
                            </div>

                            <h4 className="font-bold text-gray-700 mb-2 mt-4 flex items-center gap-2">
                              <span className="w-1 h-4 bg-gradient-to-b from-orange-500 to-amber-500 rounded-full"></span>
                              材料
                            </h4>
                            <ul className="space-y-1.5">
                              {r.ingredients.map((ing, j) => (
                                <li key={j} className="flex justify-between text-sm border-b border-gray-100 pb-1.5">
                                  <span className="text-gray-700">{ing.name}</span>
                                  <span className="text-gray-500 font-medium">{ing.amount}</span>
                                </li>
                              ))}
                            </ul>

                            <h4 className="font-bold text-gray-700 mb-2 mt-5 flex items-center gap-2">
                              <span className="w-1 h-4 bg-gradient-to-b from-orange-500 to-amber-500 rounded-full"></span>
                              作り方
                            </h4>
                            <ol className="space-y-2.5">
                              {r.steps.map((s, j) => (
                                <li key={j} className="flex gap-3 text-sm">
                                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                                    {j + 1}
                                  </span>
                                  <span className="text-gray-700 leading-relaxed pt-0.5">{s}</span>
                                </li>
                              ))}
                            </ol>

                            {r.tips && (
                              <div className="mt-5 p-3 bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-2xl">
                                <div className="text-xs font-bold text-amber-700 mb-1">💡 ポイント</div>
                                <p className="text-sm text-amber-900 leading-relaxed">{r.tips}</p>
                              </div>
                            )}

                            <div className="mt-5 pt-5 border-t border-gray-100">
                              <button onClick={() => rerollRecipe(i)} disabled={rerollingIdx !== null}
                                className="w-full p-3 rounded-2xl border-2 border-orange-300 text-orange-600 hover:bg-orange-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 font-medium">
                                {isRerolling ? (
                                  <><Loader2 className="w-4 h-4 animate-spin" />新しい料理を考えています...</>
                                ) : (
                                  <><RefreshCw className="w-4 h-4" />別の料理に変える</>
                                )}
                              </button>
                              <p className="text-xs text-gray-400 mt-2 text-center">買い物リストも自動で更新されます</p>
                              {rerollError && rerollingIdx === null && (
                                <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
                                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />{rerollError}
                                </div>
                              )}
                            </div>

                            <div className="mt-5 pt-5 border-t border-gray-100">
                              <div className="flex items-center justify-between mb-3">
                                <span className="text-sm font-bold text-gray-700">この料理どうでしたか?</span>
                                <button onClick={() => saveReview(r.name, { favorited: !rev.favorited })}
                                  className="p-1.5 rounded-full hover:bg-rose-50 transition-colors" aria-label="お気に入り">
                                  <Heart className={`w-6 h-6 transition-colors ${rev.favorited ? "fill-rose-500 text-rose-500" : "text-gray-300"}`} />
                                </button>
                              </div>
                              <div className="flex gap-1 items-center">
                                {[1,2,3,4,5].map(star => (
                                  <button key={star} onClick={() => saveReview(r.name, { rating: rev.rating === star ? 0 : star })}
                                    className="p-0.5 hover:scale-110 transition-transform" aria-label={`${star}つ星`}>
                                    <Star className={`w-7 h-7 transition-colors ${rev.rating >= star ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}`} />
                                  </button>
                                ))}
                                {rev.rating > 0 && <span className="ml-2 text-sm text-gray-600 font-medium">{rev.rating}.0</span>}
                              </div>
                              <p className="text-xs text-gray-400 mt-2">評価とお気に入りは自動で保存されます</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Shopping tab */}
            {activeTab === "shopping" && (
              <div className={`${cardClass} p-6`}>
                <div className="flex items-start justify-between mb-1 gap-2">
                  <h2 className="text-xl font-bold text-gray-800">買い物リスト 🛒</h2>
                  <button onClick={copyShoppingList}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-all flex-shrink-0 shadow-sm ${
                      copySuccess ? "bg-green-100 text-green-700 border border-green-300" : "bg-gradient-to-r from-orange-100 to-amber-100 text-orange-700 hover:from-orange-200 hover:to-amber-200 border border-orange-300"
                    }`}>
                    {copySuccess ? (<><Check className="w-4 h-4" />コピー済</>) : (<><Copy className="w-4 h-4" />コピー</>)}
                  </button>
                </div>
                <p className="text-sm text-gray-500 mb-5">タップでチェック / コピーでLINE等に共有OK</p>
                <div className="space-y-5">
                  {Object.entries(result.shoppingList).map(([cat, items]) => (
                    items && items.length > 0 && (
                      <div key={cat}>
                        <h3 className="font-bold text-gray-700 mb-2 text-sm flex items-center gap-2">
                          <span className="w-1 h-4 bg-gradient-to-b from-orange-500 to-amber-500 rounded-full"></span>
                          {cat}
                        </h3>
                        <ul className="space-y-1.5">
                          {items.map((item, i) => {
                            const key = `${cat}-${i}`;
                            const checked = checkedItems[key];
                            return (
                              <li key={i}>
                                <button onClick={() => setCheckedItems(p => ({ ...p, [key]: !p[key] }))}
                                  className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-colors ${
                                    checked ? "bg-gray-50" : "hover:bg-orange-50/50"
                                  }`}>
                                  <div className="flex items-center gap-3">
                                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all flex-shrink-0 ${
                                      checked ? "bg-gradient-to-br from-orange-500 to-amber-500 border-orange-500" : "border-gray-300"
                                    }`}>
                                      {checked && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                                    </div>
                                    <span className={`text-sm text-left ${checked ? "line-through text-gray-400" : "text-gray-700"}`}>
                                      {item.name}
                                    </span>
                                  </div>
                                  <span className={`text-sm flex-shrink-0 font-medium ${checked ? "text-gray-300" : "text-gray-500"}`}>
                                    {item.amount}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )
                  ))}
                </div>
              </div>
            )}

            {/* Favorites tab */}
            {activeTab === "favorites" && (
              <div className={`${cardClass} p-6`}>
                <h2 className="text-xl font-bold text-gray-800 mb-1">お気に入り ❤️</h2>
                <p className="text-sm text-gray-500 mb-5">これまで気に入った料理(永続保存)</p>
                {favorites.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <Heart className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">まだお気に入りはありません</p>
                    <p className="text-xs mt-1">レシピを開いて♡ボタンで追加できます</p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {favorites.map((f, i) => (
                      <li key={i} className="flex items-center justify-between p-3 border border-gray-200 rounded-2xl hover:bg-orange-50/50 transition-colors bg-gradient-to-br from-white to-rose-50/30">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <Heart className="w-4 h-4 fill-rose-500 text-rose-500 flex-shrink-0" />
                          <span className="font-medium text-gray-800 truncate">{f.name}</span>
                        </div>
                        {f.rating > 0 && (
                          <div className="flex gap-0.5 ml-2 flex-shrink-0">
                            {[1,2,3,4,5].map(s => (
                              <Star key={s} className={`w-3.5 h-3.5 ${f.rating >= s ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}`} />
                            ))}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {favorites.length > 0 && (
                  <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl text-xs text-blue-700">
                    💡 将来的に: お気に入りデータから人気メニューを分析し、関連レシピ本や食材セットを提案する機能の元データになります
                  </div>
                )}
              </div>
            )}

            <button onClick={reset}
              className="w-full mt-4 bg-white/90 backdrop-blur-sm border-2 border-orange-300 text-orange-600 hover:bg-orange-50 font-bold py-3 px-6 rounded-2xl transition-colors flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4" />
              最初からやり直す
            </button>
          </div>
        )}

        {step >= 1 && step <= TOTAL_QUESTIONS && (
          <div className="flex gap-3 mt-4">
            <button onClick={back}
              className="flex-1 bg-white/90 backdrop-blur-sm border-2 border-gray-200 text-gray-700 hover:bg-white hover:border-gray-300 font-bold py-3 px-6 rounded-2xl transition-colors flex items-center justify-center gap-2">
              <ChevronLeft className="w-4 h-4" />
              戻る
            </button>
            <button onClick={next} disabled={!canProceed()}
              className={`flex-1 py-3 px-6 ${
                canProceed() ? primaryBtnClass : "bg-gray-200 text-gray-400 cursor-not-allowed rounded-2xl font-bold flex items-center justify-center gap-2"
              }`}>
              {step === TOTAL_QUESTIONS ? (
                <><Sparkles className="w-4 h-4" />献立を作る</>
              ) : (
                <>次へ<ChevronRight className="w-4 h-4" /></>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
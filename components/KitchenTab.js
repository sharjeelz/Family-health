"use client";

import { useCallback, useEffect, useState } from "react";
import GroceryTab from "./GroceryTab";
import KitchenSearch from "./KitchenSearch";
import { fetchJson } from "../lib/fetchJson";
import ShareList from "./ShareList";
import ScrollPanel from "./ScrollPanel";
import MealTiming from "./MealTiming";
import HydrationGuide from "./HydrationGuide";
import BreadGuide from "./BreadGuide";

// MyKitchen — recipes from the RecipyAI project, fetched server-side so no
// credentials or account details reach the tablet. Two views: the library,
// and one recipe opened for cooking.
export default function KitchenTab({ view = "recipes" }) {
  const [state, setState] = useState({ status: "loading" });
  const [recipe, setRecipe] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  // Grocery and the guides live here rather than in the dock: cooking and
  // shopping belong together. The header switches between them.
  const sub = view;

  useEffect(() => {
    let alive = true;
    fetchJson("/api/kitchen/recipes")
      .then((d) => {
        if (!alive) return;
        if (d.enabled === false) setState({ status: "unconfigured" });
        else setState({ status: "ready", recipes: d.recipes || [] });
      })
      .catch((e) => alive && setState({ status: "error", error: e.message }));
    return () => {
      alive = false;
    };
  }, []);

  const open = useCallback(function open(id) {
    setLoadingId(id);
    fetchJson(`/api/kitchen/recipes/${id}`)
      .then((d) => setRecipe(d.recipe))
      .catch((e) => setState({ status: "error", error: e.message }))
      .finally(() => setLoadingId(null));
  }, []);

  if (recipe && sub === "recipes") return <RecipeView recipe={recipe} onBack={() => setRecipe(null)} />;

  return (
    <div data-ui="converted" className="h-full">
      {sub === "grocery" && <GroceryTab />}

      {/* Meal timing, water and the bread guide used to sit behind a floating
          button on every screen. */}
      {sub === "guides" && (
        <ScrollPanel className="h-full">
          <div className="grid grid-cols-3 gap-5 items-start">
            <MealTiming defaultOpen />
            <HydrationGuide defaultOpen />
            <BreadGuide defaultOpen />
          </div>
        </ScrollPanel>
      )}

      {sub === "recipes" && (
      <ScrollPanel className="h-full">
      <div className="space-y-5">
      {state.status !== "unconfigured" && <KitchenSearch onOpenRecipe={open} />}
      <section className="bg-surface rounded-3xl shadow-tile p-5">
        <h2 className="font-title text-2xl text-fg mb-1">My kitchen</h2>
        <p className="text-lg text-muted mb-4">Recipes saved in RecipyAI.</p>

        {state.status === "loading" && (
          <p className="text-center text-muted text-lg py-6">Loading…</p>
        )}

        {state.status === "unconfigured" && (
          <div className="rounded-2xl border border-dashed border-line bg-raised p-5 text-center">
            <p className="text-lg font-700 text-fg">Not connected yet</p>
            <p className="text-lg text-muted mt-1 leading-snug">
              Set RECIPYAI_URL, RECIPYAI_EMAIL and RECIPYAI_PASSWORD in .env.local,
              with the RecipyAI backend running.
            </p>
          </div>
        )}

        {state.status === "error" && (
          <div className="rounded-2xl border border-dashed border-line bg-raised p-5 text-center">
            <p className="text-lg font-700 text-fg">Can't reach RecipyAI</p>
            <p className="text-lg text-muted mt-1">{state.error}</p>
          </div>
        )}

        {state.status === "ready" && state.recipes.length === 0 && (
          <p className="text-center text-muted text-lg py-6">No recipes saved yet.</p>
        )}

        {state.status === "ready" && state.recipes.length > 0 && (
          <ul className="grid gap-4 grid-cols-3">
            {state.recipes.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => open(r.id)}
                  disabled={loadingId === r.id}
                  className="w-full text-left rounded-2xl bg-raised border border-line overflow-hidden active:scale-[0.99] transition disabled:opacity-50"
                >
                  {r.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.thumbnail} alt="" className="w-full h-36 object-cover" />
                  )}
                  <div className="p-3.5">
                    <p className="font-800 text-lg text-fg leading-snug">{r.title}</p>
                    <p className="text-base text-muted font-600 mt-1">
                      {[r.cuisine, r.minutes ? `${r.minutes} min` : null].filter(Boolean).join(" · ") || "—"}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>
      </ScrollPanel>
      )}
    </div>
  );
}

// Pull the video id out of whatever form the source URL takes — watch links,
// youtu.be, shorts and embeds all appear depending on where the recipe came
// from. Anything else is not YouTube and just gets a plain link.
function youtubeId(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (!host.endsWith("youtube.com")) return null;
    if (u.pathname === "/watch") return u.searchParams.get("v");
    const m = u.pathname.match(/^\/(shorts|embed|v)\/([^/?]+)/);
    return m ? m[2] : null;
  } catch {
    return null;
  }
}

// The video the recipe came from. The iframe is only created once the poster
// is tapped: otherwise every recipe you open would start loading YouTube in
// the background, on a screen that is on all day.
function VideoPlayer({ url, poster, title }) {
  const [playing, setPlaying] = useState(false);
  const id = youtubeId(url);

  if (!id) {
    return url ? (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center h-16 px-6 rounded-2xl text-lg font-700 text-accent bg-accent/15"
      >
        Open the source ↗
      </a>
    ) : null;
  }

  return (
    <div className="relative rounded-2xl overflow-hidden bg-inverse aspect-video">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title || "Recipe video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      ) : (
        <button
          onClick={() => setPlaying(true)}
          aria-label="Play the recipe video"
          className="absolute inset-0 w-full h-full group"
        >
          {poster && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={poster} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80" />
          )}
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-16 h-16 rounded-full bg-surface flex items-center justify-center shadow-tile transition">
              <span className="ml-1 border-y-[11px] border-y-transparent border-l-[18px] border-l-fg" />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

// One recipe, laid out for reading at arm's length while cooking. Can be read
// in Urdu: RecipyAI translates on demand and caches it, so the wait only
// happens the first time a recipe is opened in a given language.
function RecipeView({ recipe, onBack }) {
  const [urdu, setUrdu] = useState(null);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState(null);
  const [showUrdu, setShowUrdu] = useState(false);

  function toggleUrdu() {
    if (urdu) return setShowUrdu((v) => !v);
    setTranslating(true);
    setError(null);
    fetchJson(`/api/kitchen/recipes/${recipe.id}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: "ur" }),
    })
      .then((d) => {
        if (!d.translation) throw new Error("translation came back empty");
        setUrdu(d.translation);
        setShowUrdu(true);
      })
      .catch((e) => setError(e.message))
      .finally(() => setTranslating(false));
  }

  // Everything below reads from `view`, so the two languages share one layout.
  const view = showUrdu && urdu ? urdu : recipe;

  const ur = showUrdu && Boolean(urdu);
  const rtl = ur ? { dir: "rtl", lang: "ur" } : {};
  const urFont = ur ? "font-urdu leading-loose" : "";

  // Share whatever is on screen — if someone is reading it in Urdu, that is
  // the version worth sending. The video link goes along: a written method
  // loses the bits you only catch by watching.
  const shareText = [
    view.title,
    [
      view.cuisine,
      view.minutes ? `${view.minutes} min` : null,
      view.servings ? `serves ${view.servings}` : null,
    ]
      .filter(Boolean)
      .join(" · "),
    "",
    ur ? "اجزاء" : "Ingredients",
    ...view.ingredients.map(
      (i) =>
        `• ${[i.quantity, i.unit, i.item].filter(Boolean).join(" ")}${i.notes ? ` (${i.notes})` : ""}`
    ),
    "",
    ur ? "ترکیب" : "Method",
    ...view.steps.map((s, n) => `${n + 1}. ${s.text}`),
    ...(view.tips.length
      ? ["", ur ? "مشورے" : "Tips", ...view.tips.map((t) => `• ${t}`)]
      : []),
    ...(recipe.sourceUrl ? ["", ur ? "ویڈیو" : "Video", recipe.sourceUrl] : []),
  ].join("\n");

  // Laid out for cooking at the fridge: the title bar across the top, then the
  // video and ingredients on the left and the method on the right, each
  // scrolling on its own so the ingredients stay in view while you follow the
  // steps.
  return (
    <div data-ui="converted" className="h-full flex flex-col gap-4">
      <div className="shrink-0 flex items-center gap-4">
        <button
          onClick={onBack}
          className="shrink-0 h-16 px-6 rounded-2xl text-lg font-700 text-fg bg-raised active:scale-[0.97] transition"
        >
          ← All recipes
        </button>
        <div className="min-w-0 flex-1">
          <h2
            {...rtl}
            className={`text-3xl text-fg leading-tight truncate ${ur ? "font-urdu leading-[1.9]" : "font-title"}`}
          >
            {view.title}
          </h2>
          <p className="text-lg text-muted">
            {[view.cuisine, view.minutes ? `${view.minutes} min` : null,
              view.servings ? `serves ${view.servings}` : null].filter(Boolean).join(" · ")}
          </p>
        </div>
        <button
          onClick={toggleUrdu}
          disabled={translating}
          aria-pressed={ur}
          className={`shrink-0 h-16 min-w-[64px] px-6 rounded-2xl text-lg transition active:scale-[0.97] disabled:opacity-50 ${
            ur ? "bg-good text-on-inverse font-700" : "bg-raised text-fg font-urdu"
          }`}
        >
          {translating ? "…" : ur ? "English" : "اردو"}
        </button>
      </div>

      {error && <p className="shrink-0 text-accent font-700 text-lg">{error}</p>}

      <div className="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-5">
        <section className="rounded-3xl bg-surface border border-line shadow-tile p-5 flex flex-col min-h-0">
          <ScrollPanel className="flex-1">
            {/* The original video — handy for the bits a written method loses. */}
            <VideoPlayer url={recipe.sourceUrl} poster={recipe.thumbnail} title={recipe.title} />

            <h3 className={`text-2xl text-fg mt-5 mb-3 ${ur ? "font-urdu" : "font-title"}`}>
              {ur ? "اجزاء" : "Ingredients"}
            </h3>
            <ul className="space-y-2" {...rtl}>
              {view.ingredients.map((i, n) => (
                <li key={n} className={`text-xl text-fg flex gap-3 ${ur ? urFont : "leading-snug"}`}>
                  <span className="text-accent font-700 shrink-0">
                    {[i.quantity, i.unit].filter(Boolean).join(" ")}
                  </span>
                  <span>
                    {i.item}
                    {i.notes && <span className="text-muted"> · {i.notes}</span>}
                  </span>
                </li>
              ))}
            </ul>

            {view.summary && (
              <p {...rtl} className={`text-lg text-muted mt-5 ${ur ? urFont : "leading-relaxed"}`}>
                {view.summary}
              </p>
            )}

            {/* Send the recipe to whoever is actually cooking. */}
            <ShareList
              body={shareText}
              // What the QR falls back to when the full recipe will not fit.
              compact={[view.title, recipe.sourceUrl].filter(Boolean).join("\n")}
              label="recipe"
            />
          </ScrollPanel>
        </section>

        <section className="rounded-3xl bg-surface border border-line shadow-tile p-5 flex flex-col min-h-0">
          <h3 className={`shrink-0 text-2xl text-fg mb-3 ${ur ? "font-urdu" : "font-title"}`}>
            {ur ? "ترکیب" : "Method"}
          </h3>
          <ScrollPanel className="flex-1">
            <ol className="space-y-4" {...rtl}>
              {view.steps.map((s, n) => (
                <li key={n} className="flex gap-4">
                  <span className="shrink-0 w-10 h-10 rounded-full bg-raised text-fg font-700 text-lg flex items-center justify-center">
                    {n + 1}
                  </span>
                  <p className={`text-xl text-fg flex-1 ${ur ? urFont : "leading-relaxed"}`}>
                    {s.text}
                    {s.seconds ? (
                      <span className="text-muted font-700"> · {Math.round(s.seconds / 60)} min</span>
                    ) : null}
                  </p>
                </li>
              ))}
            </ol>

            {view.tips.length > 0 && (
              <>
                <h3 className={`text-xl text-fg mt-6 mb-2 ${ur ? "font-urdu" : "font-title"}`}>
                  {ur ? "مشورے" : "Tips"}
                </h3>
                <ul className="space-y-1.5" {...rtl}>
                  {view.tips.map((t, n) => (
                    <li key={n} className={`text-lg text-fg/80 ${ur ? urFont : "leading-relaxed"}`}>{t}</li>
                  ))}
                </ul>
              </>
            )}
          </ScrollPanel>
        </section>
      </div>
    </div>
  );
}

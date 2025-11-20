"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, BookOpen, X } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

const HTMLFlipBook = dynamic(() => import("react-pageflip"), { ssr: false });

type Step = { title?: string; desc?: string; img?: string; step?: number };
type Recipe = {
  id: string;
  title: string;
  description?: string;
  image?: string;
  steps?: Step[];
  calories?: number | null;
  type?: string | null;
  visit_count?: number | null;
  youtubeId?: string | null;
  ingredients?: string[];
};

export default function CookbookPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState(false);
  const flipRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [pdfProcessing, setPdfProcessing] = useState(false);

  const flipSoundPath = "/flip.mp3";

  useEffect(() => {
    const a = new Audio(flipSoundPath);
    a.preload = "auto";
    audioRef.current = a;
  }, []);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from("recipes").select("*");
      if (error) {
        console.error("Supabase error:", error);
        setRecipes([]);
      } else {
        const normalized: Recipe[] = (data || []).map((r: any) => ({
          id: r.id,
          title: r.title ?? "Untitled",
          description: r.description ?? "",
          image: r.image ?? "",
          steps: Array.isArray(r.steps) ? r.steps : [],
          calories: r.calories ?? null,
          type: r.type ?? null,
          visit_count: r.visit_count ?? null,
          youtubeId: r.youtubeId ?? null,
          ingredients: r.ingredients || [], 
        }));
        setRecipes(normalized);
      }
      setLoading(false);
    })();
  }, []);

  const toggleSelect = (id: string) =>
    setSelectedIds((s) => ({ ...s, [id]: !s[id] }));

  const selectedRecipes = recipes.filter((r) => selectedIds[r.id]);

  const handleOpenBook = () => {
    if (selectedRecipes.length === 0) {
      setSelectedIds(Object.fromEntries(recipes.map((r) => [r.id, true])));
      setTimeout(() => setOpen(true), 60);
    } else {
      setOpen(true);
    }
  };

  const playFlip = async () => {
    try {
      if (!audioRef.current) return;
      audioRef.current.currentTime = 0;
      await audioRef.current.play();
    } catch {}
  };

  const next = async () => {
    if (!flipRef.current) return;
    await playFlip();
    flipRef.current.pageFlip().flipNext();
  };

  const prev = async () => {
    if (!flipRef.current) return;
    await playFlip();
    flipRef.current.pageFlip().flipPrev();
  };

  const exportToPDF = async () => {
    const list = selectedRecipes.length ? selectedRecipes : recipes;
    if (list.length === 0) {
      alert("No recipes to export.");
      return;
    }
    setPdfProcessing(true);

    try {
      const container = document.createElement("div");
      container.style.position = "fixed";
      container.style.left = "-10000px";
      container.style.top = "0";
      document.body.appendChild(container);

      const pageStyle =
        "width:210mm; height:297mm; box-sizing:border-box; background:white; font-family:Georgia, serif;";

      for (const r of list) {
        const left = document.createElement("div");
        left.setAttribute("style", `${pageStyle}; padding:0; display:block;`);
        left.innerHTML = `<div style="width:100%; height:100%; position:relative; overflow:hidden;">
          <img src="${r.image || "/placeholder.png"}" style="width:100%; height:100%; object-fit:cover;" />
          <div style="position:absolute; left:28px; bottom:28px; background:rgba(0,0,0,0.45); color:white; padding:8px 12px; border-radius:4px; font-size:20px;">
            ${escapeHtml(r.title)}
          </div>
        </div>`;
        container.appendChild(left);

        const right = document.createElement("div");
        right.setAttribute("style", `${pageStyle}; padding:48px 56px; display:block;`);

        const ingredients = r.ingredients || [];
        const steps = (r.steps || []).slice(0, 5);

        const stepsHtml = steps
          .map(
            (s: any, i) => `<div style="margin-bottom:20px;">
            <div style="display:flex; gap:12px;">
              <div style="font-weight:700; font-size:16px; min-width:28px;">${s.step ?? i + 1}.</div>
              <div>
                <div style="font-weight:600; margin-bottom:4px; font-size:15px;">${escapeHtml(
                  s.title || ""
                )}</div>
                <div style="font-size:14px; color:#444;">${escapeHtml(s.desc || "")}</div>
              </div>
            </div>
          </div>`
          )
          .join("");

        right.innerHTML = `<h2 style="font-size:26px; letter-spacing:1px; font-weight:600; text-transform:uppercase; border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:22px;">
        ${escapeHtml(r.title)}
        </h2>

        <div style="display:flex; gap:24px;">
          <div style="width:48%; border-radius:8px; overflow:hidden;">
            <img src="${r.image || "/placeholder.png"}" style="width:100%; height:260px; object-fit:cover; border-radius:4px;" />
          </div>
          <div style="flex:1;">
            <p style="margin-bottom:12px; color:#444; font-size:15px;">${escapeHtml(
              r.description || ""
            )}</p>
            <div style="display:flex; gap:20px; margin-top:20px;">
              <div style="font-size:13px;">⏱ Prep Time: 30 min</div>
              <div style="font-size:13px;">🍽 ${r.type || "Recipe"}</div>
              <div style="font-size:13px;">🔥 ${r.calories ? `${r.calories} kcal` : ""}</div>
            </div>
          </div>
        </div>

        <div style="display:flex; margin-top:40px; gap:50px;">
          <div style="width:40%;">
            <h3 style="font-size:18px; font-weight:600; border-bottom:1px solid #000; padding-bottom:6px; margin-bottom:10px;">Ingredients</h3>
            <ul style="margin-left:18px; margin-top:8px;">
              ${
                ingredients.length > 0
                  ? ingredients.map((ing) => `<li style="margin-bottom:6px; font-size:15px;">${escapeHtml(ing)}</li>`).join("")
                  : `<div style="color:#777; font-size:14px;">No ingredients found.</div>`
              }
            </ul>
          </div>

          <div style="width:60%;">
            <h3 style="font-size:18px; font-weight:600; border-bottom:1px solid #000; padding-bottom:6px; margin-bottom:10px;">Directions</h3>
            ${stepsHtml || `<div style='color:#777; font-size:14px;'>No steps available.</div>`}
          </div>
        </div>`;
        container.appendChild(right);
      }

      await waitForImagesToLoad(container);

      const pdf = new jsPDF("p", "mm", "a4");
      const pages = Array.from(container.children) as HTMLElement[];
      for (let i = 0; i < pages.length; i++) {
        const canvas = await html2canvas(pages[i], { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL("image/jpeg", 0.95);
        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, "JPEG", 0, 0, 210, 297);
      }

      pdf.save(`Cookbook-${new Date().toISOString().slice(0, 10)}.pdf`);
      container.remove();
    } catch (err) {
      console.error("PDF error", err);
      alert("Failed to export PDF. See console for details.");
    } finally {
      setPdfProcessing(false);
    }
  };

  function escapeHtml(s: any) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function waitForImagesToLoad(container: HTMLElement) {
    const imgs = Array.from(container.querySelectorAll("img")) as HTMLImageElement[];
    if (!imgs.length) return Promise.resolve();
    return Promise.all(
      imgs.map(
        (img) =>
          new Promise<void>((resolve) => {
            if (img.complete) return resolve();
            img.onload = () => resolve();
            img.onerror = () => resolve();
          })
      )
    );
  }

  return (
    <div className="min-h-screen p-6">
      <h1 className="text-3xl font-bold mb-4">Cookbook Builder</h1>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="col-span-1 bg-white rounded-lg shadow p-4">
          <h2 className="font-semibold mb-3">Select recipes to include</h2>

          {loading ? (
            <div>Loading recipes...</div>
          ) : recipes.length === 0 ? (
            <div className="text-sm text-gray-500">No recipes found.</div>
          ) : (
            <div className="space-y-2 max-h-[60vh] overflow-auto pr-2">
              {recipes.map((r) => (
                <label
                  key={r.id}
                  className="flex items-center gap-3 p-2 rounded hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={!!selectedIds[r.id]}
                    onChange={() => toggleSelect(r.id)}
                  />
                  <img
                    src={r.image || "/placeholder.png"}
                    alt={r.title}
                    style={{ width: 56, height: 44, objectFit: "cover", borderRadius: 6 }}
                  />
                  <div>
                    <div className="font-medium">{r.title}</div>
                    <div className="text-xs text-gray-500">{r.description?.slice(0, 80)}</div>
                  </div>
                </label>
              ))}
            </div>
          )}

          <div className="flex gap-3 mt-4">
            <button
              onClick={() => {
                const allSelected = recipes.every((r) => selectedIds[r.id]);
                if (allSelected) setSelectedIds({});
                else setSelectedIds(Object.fromEntries(recipes.map((r) => [r.id, true])));
              }}
              className="bg-gray-100 px-3 py-2 rounded"
            >
              Toggle all
            </button>

            <button onClick={handleOpenBook} className="bg-green-600 text-white px-3 py-2 rounded">
              Generate Recipe Book
            </button>

            <button
              onClick={exportToPDF}
              className="bg-blue-600 text-white px-3 py-2 rounded"
              disabled={pdfProcessing}
            >
              {pdfProcessing ? "Exporting..." : "Export as PDF"}
            </button>
          </div>
        </div>

        <div className="col-span-2">
          <div className="bg-white rounded-lg shadow p-4 mb-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Selected Recipes Preview</h3>
              <div className="text-sm text-gray-500">{selectedRecipes.length} selected</div>
            </div>

            <div className="mt-4">
              {selectedRecipes.length === 0 ? (
                <div className="text-sm text-gray-500">No recipes selected. Click "Generate Recipe Book" to open with all recipes.</div>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {selectedRecipes.map((r) => (
                    <div key={r.id} className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded border">
                      <img src={r.image || "/placeholder.png"} alt={r.title} style={{ width: 56, height: 44, objectFit: "cover", borderRadius: 6 }} />
                      <div className="text-sm">{r.title}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <h4 className="font-semibold mb-3">Flipbook Viewer</h4>
            <div className="book-perspective">
              <div className="book-size relative">
                {!open ? (
                  <div className="flex items-center justify-center h-full">
                    <motion.button onClick={handleOpenBook} className="flex items-center gap-3 bg-white border border-gray-200 shadow-lg rounded-xl px-6 py-3">
                      <BookOpen />
                      <span className="font-semibold">Open Cookbook</span>
                    </motion.button>
                  </div>
                ) : (
                  <AnimatePresence>
                    <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="absolute inset-0">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="absolute left-4 z-40 top-1/2 -translate-y-1/2">
                          <button onClick={prev} className="bg-white/90 p-2 rounded-full shadow">
                            <ChevronLeft />
                          </button>
                        </div>
                        <div className="absolute right-4 z-40 top-1/2 -translate-y-1/2">
                          <button onClick={next} className="bg-white/90 p-2 rounded-full shadow">
                            <ChevronRight />
                          </button>
                        </div>
                        <div className="absolute top-4 right-4 z-40">
                          <button onClick={() => setOpen(false)} className="bg-white/90 p-2 rounded-full shadow"><X /></button>
                        </div>

                        {HTMLFlipBook ? (
                          <HTMLFlipBook width={700} height={990} ref={flipRef} showCover={true} className="rpf-book shadow-2xl rounded-xl bg-white">
                            <div className="rpf-page book-cover">
                              <div
                                className="page-inner flex flex-col justify-center items-center h-full text-center"
                                style={{
                                  backgroundImage: `url('/cookbook.png')`,
                                  backgroundSize: "cover",
                                  backgroundPosition: "center",
                                  color: "white",
                                  textShadow: "0 3px 12px rgba(0,0,0,0.4)",
                                }}
                              >
                              </div>
                            </div>

                            {(selectedRecipes.length ? selectedRecipes : recipes).flatMap((r) => [
                              <div key={r.id + "-left"} className="rpf-page">
                                <div
                                  className="page-inner"
                                  style={{
                                    backgroundImage: `url(${r.image || "/placeholder.png"})`,
                                    backgroundSize: "cover",
                                    backgroundPosition: "center",
                                    height: "100%",
                                    padding: 24,
                                    display: "flex",
                                    alignItems: "flex-end",
                                    color: "white",
                                    textShadow: "0 4px 12px rgba(0,0,0,0.5)",
                                  }}
                                >
                                  <div style={{ display: "flex", width: "100%", alignItems: "flex-end", color: "black" }}>
                                    <div style={{ transform: "rotate(-90deg)", transformOrigin: "left bottom", marginLeft: -24, marginBottom: -8, letterSpacing: 2, fontWeight: 700 }}>
                                      <span style={{ background: "rgba(255,255,255,0.06)", padding: "6px 10px", borderRadius: 4 }}>{r.title}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>,

                              <div key={r.id + "-right"} className="rpf-page">
                                <div className="page-inner" style={{ padding: "48px 56px", fontFamily: "Georgia, serif", color: "#222", lineHeight: "1.55" }}>
                                  <h2 style={{ fontSize: 26, letterSpacing: 1, fontWeight: 600, textTransform: "uppercase", borderBottom: "2px solid #000", paddingBottom: 8, marginBottom: 22 }}>{r.title}</h2>
                                  <div style={{ display: "flex", gap: 24 }}>
                                    <div style={{ width: "48%", borderRadius: 8, overflow: "hidden" }}>
                                      <img src={r.image || "/placeholder.png"} alt={r.title} style={{ width: "100%", height: 260, objectFit: "cover", borderRadius: 4 }} />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                      <p style={{ marginBottom: 12, color: "#444", fontSize: 15 }}>{r.description}</p>
                                      <div style={{ display: "flex", gap: 20, marginTop: 20 }}>
                                        <div style={{ fontSize: 13 }}>⏱ Prep Time: 30 min</div>
                                        <div style={{ fontSize: 13 }}>🍽 {r.type || "Recipe"}</div>
                                        <div style={{ fontSize: 13 }}>🔥 {r.calories ? `${r.calories} kcal` : ""}</div>
                                      </div>
                                    </div>
                                  </div>

                                  <div style={{ display: "flex", marginTop: 40, gap: 50 }}>
                                    <div style={{ width: "40%" }}>
                                      <h3 style={{ fontSize: 18, fontWeight: 600, borderBottom: "1px solid #000", paddingBottom: 6, marginBottom: 10 }}>Ingredients</h3>
                                      <ul style={{ marginLeft: 18, marginTop: 8 }}>
                                        {r.ingredients && r.ingredients.length > 0 ? r.ingredients.map((ing, i) => <li key={i} style={{ marginBottom: 6, fontSize: 15 }}>{ing}</li>) : <div style={{ color: "#777", fontSize: 14 }}>No ingredients found.</div>}
                                      </ul>
                                    </div>

                                    <div style={{ width: "60%" }}>
                                      <h3 style={{ fontSize: 18, fontWeight: 600, borderBottom: "1px solid #000", paddingBottom: 6, marginBottom: 10 }}>Directions</h3>
                                      {(r.steps || []).slice(0, 5).map((s, i) => (
                                        <div key={i} style={{ marginBottom: 20 }}>
                                          <div style={{ display: "flex", gap: 12 }}>
                                            <div style={{ fontWeight: 700, fontSize: 16, minWidth: 28 }}>{s.step ?? i + 1}.</div>
                                            <div>
                                              <div style={{ fontWeight: 600, marginBottom: 4, fontSize: 15 }}>{s.title}</div>
                                              <div style={{ fontSize: 14, color: "#444", marginBottom: 10 }}>{s.desc}</div>
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>,
                            ])}

                            <div className="rpf-page book-cover">
                              <div className="page-inner flex flex-col justify-center items-center h-full text-center">
                                <h2 className="text-2xl font-bold">End of Cookbook</h2>
                                <p className="text-gray-600 mt-2">Exported with your selections</p>
                              </div>
                            </div>
                          </HTMLFlipBook>
                        ) : (
                          <div>Loading book engine...</div>
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 text-sm text-gray-500">Tip: Select recipes on the left, then click "Generate Recipe Book" to open the realistic cookbook.</div>
    </div>
  );
}

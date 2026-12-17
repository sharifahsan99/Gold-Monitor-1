import React, { useState, useEffect, useMemo } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  Link2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  AlertCircle,
  X,
} from "lucide-react";
import { adminFetch } from "../lib/adminAuth";

export interface RedirectRule {
  id: string;
  sourcePath: string;
  targetUrl: string;
  statusCode: 301 | 302 | 410;
  enabled: boolean;
  matchTrailingSlash: boolean;
  note?: string;
  hits: number;
  createdAt: string;
  updatedAt: string;
}

interface RedirectManagerPanelProps {
  onToast?: (message: string) => void;
}

const TARGET_PRESETS = [
  { label: "News Index", path: "/news" },
  { label: "Homepage", path: "/" },
  { label: "Bangladesh (BAJUS)", path: "/bangladesh-gold-price" },
  { label: "India Gold Price", path: "/india-gold-price" },
  { label: "UAE / Dubai", path: "/uae-gold-price" },
  { label: "USA Gold Price", path: "/us-gold-price" },
  { label: "Calculator", path: "/calculator" },
  { label: "All Countries", path: "/countries" },
];

const QUICK_GSC_SUGGESTIONS = [
  {
    sourcePath: "/news/bajus-updates-gold-prices-in-bangladesh",
    targetUrl: "/bangladesh-gold-price",
    statusCode: 301 as const,
    note: "GSC deleted BAJUS article -> Bangladesh Gold Price",
  },
  {
    sourcePath: "/news/gold-price-climbs-above-4500-as-softer-us-inflation-boosts-market",
    targetUrl: "/news",
    statusCode: 301 as const,
    note: "GSC deleted article -> Gold News index",
  },
  {
    sourcePath: "/news/dubai-gold-price-uae-market",
    targetUrl: "/uae-gold-price",
    statusCode: 301 as const,
    note: "GSC deleted UAE article -> UAE Gold Price",
  },
];

export default function RedirectManagerPanel({ onToast }: RedirectManagerPanelProps) {
  const [rules, setRules] = useState<RedirectRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "ACTIVE" | "301" | "302" | "410">("ALL");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Create / Edit Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sourcePath, setSourcePath] = useState("");
  const [targetUrl, setTargetUrl] = useState("/news");
  const [statusCode, setStatusCode] = useState<301 | 302 | 410>(301);
  const [matchTrailingSlash, setMatchTrailingSlash] = useState(true);
  const [enabled, setEnabled] = useState(true);
  const [note, setNote] = useState("");

  const notify = (msg: string) => {
    if (onToast) onToast(msg);
  };

  const fetchRules = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await adminFetch("/api/admin/redirects");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to load redirect rules");
      }
      setRules(Array.isArray(data.rules) ? data.rules : []);
    } catch (err: any) {
      setErrorMsg(err?.message || "Could not load redirects");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setSourcePath("");
    setTargetUrl("/news");
    setStatusCode(301);
    setMatchTrailingSlash(true);
    setEnabled(true);
    setNote("");
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanedSource = sourcePath.trim();
    if (!cleanedSource) {
      setErrorMsg("Please enter a Source URL path (e.g. /old-article).");
      return;
    }

    setIsSaving(true);
    try {
      const endpoint = editingId ? `/api/admin/redirects/${encodeURIComponent(editingId)}` : "/api/admin/redirects";
      const method = editingId ? "PUT" : "POST";
      const res = await adminFetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourcePath: cleanedSource,
          targetUrl: statusCode === 410 ? "" : targetUrl.trim(),
          statusCode,
          matchTrailingSlash,
          enabled,
          note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to save redirect rule");
      }
      if (Array.isArray(data.rules)) {
        setRules(data.rules);
      } else {
        await fetchRules();
      }
      notify(editingId ? "Redirect rule updated & live!" : "New URL redirect rule created & active!");
      resetForm();
      window.dispatchEvent(new Event("gm-redirects-updated"));
    } catch (err: any) {
      setErrorMsg(err?.message || "Error saving redirect rule");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditRule = (rule: RedirectRule) => {
    setEditingId(rule.id);
    setSourcePath(rule.sourcePath);
    setTargetUrl(rule.targetUrl || "/news");
    setStatusCode(rule.statusCode);
    setMatchTrailingSlash(rule.matchTrailingSlash);
    setEnabled(rule.enabled);
    setNote(rule.note || "");
    setErrorMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleEnabled = async (rule: RedirectRule) => {
    try {
      const res = await adminFetch(`/api/admin/redirects/${encodeURIComponent(rule.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !rule.enabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to update status");
      if (Array.isArray(data.rules)) setRules(data.rules);
      notify(`${rule.sourcePath} is now ${!rule.enabled ? "Active" : "Paused"}`);
      window.dispatchEvent(new Event("gm-redirects-updated"));
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to toggle rule");
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/redirects/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to delete rule");
      if (Array.isArray(data.rules)) {
        setRules(data.rules);
      } else {
        setRules((prev) => prev.filter((r) => r.id !== id));
      }
      setConfirmDeleteId(null);
      if (editingId === id) resetForm();
      notify("Redirect rule deleted.");
      window.dispatchEvent(new Event("gm-redirects-updated"));
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to delete rule");
    }
  };

  const handleApplySuggestion = (sug: typeof QUICK_GSC_SUGGESTIONS[number]) => {
    const existing = rules.find((r) => r.sourcePath === sug.sourcePath.toLowerCase());
    if (existing) {
      handleEditRule(existing);
      notify("Loaded existing rule into editor.");
      return;
    }
    setEditingId(null);
    setSourcePath(sug.sourcePath);
    setTargetUrl(sug.targetUrl);
    setStatusCode(sug.statusCode);
    setMatchTrailingSlash(true);
    setEnabled(true);
    setNote(sug.note);
    setErrorMsg(null);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(rules, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `goldmonitor_redirects_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify("Redirect rules exported as JSON.");
  };

  const stats = useMemo(() => {
    const total = rules.length;
    const active = rules.filter((r) => r.enabled).length;
    const permanent = rules.filter((r) => r.statusCode === 301).length;
    const gone = rules.filter((r) => r.statusCode === 410).length;
    const hits = rules.reduce((sum, r) => sum + (Number(r.hits) || 0), 0);
    return { total, active, permanent, gone, hits };
  }, [rules]);

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rules.filter((r) => {
      if (filterType === "ACTIVE" && !r.enabled) return false;
      if (filterType === "301" && r.statusCode !== 301) return false;
      if (filterType === "302" && r.statusCode !== 302) return false;
      if (filterType === "410" && r.statusCode !== 410) return false;
      if (!q) return true;
      return (
        r.sourcePath.toLowerCase().includes(q) ||
        (r.targetUrl || "").toLowerCase().includes(q) ||
        (r.note || "").toLowerCase().includes(q)
      );
    });
  }, [rules, searchQuery, filterType]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/25">
              <Link2 className="w-5 h-5" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              SEO URL Redirect Manager (301 / 302 / 410)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            পুরোনো, ডিলিট হওয়া বা Google Search Console-এ আসা যেকোনো URL সরাসরি 301/302 রিডাইরেক্ট করুন অথবা 410 Gone সেট করুন।
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchRules}
            disabled={isLoading}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-700 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-amber-500/30 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total Rules", value: stats.total, accent: "text-white" },
          { label: "Active Live", value: stats.active, accent: "text-emerald-400" },
          { label: "301 Permanent", value: stats.permanent, accent: "text-amber-400" },
          { label: "410 Gone", value: stats.gone, accent: "text-rose-400" },
          { label: "Total Redirect Hits", value: stats.hits, accent: "text-sky-400" },
        ].map((item) => (
          <div key={item.label} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{item.label}</div>
            <div className={`text-2xl font-black mt-1 ${item.accent}`}>{item.value}</div>
          </div>
        ))}
      </div>

      {/* Add / Edit Redirect Rule Form */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-amber-400" />
            <h3 className="font-extrabold text-white text-base">
              {editingId ? "Edit URL Redirect Rule" : "Create New URL Redirect Rule"}
            </h3>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel Edit</span>
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Source Path */}
            <div className="md:col-span-5 space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
                Source Path (যে পুরোনো URL রিডাইরেক্ট করবেন) *
              </label>
              <input
                type="text"
                value={sourcePath}
                onChange={(e) => setSourcePath(e.target.value)}
                placeholder="/news/old-article-slug বা /gold-news/"
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none font-mono"
                required
              />
            </div>

            {/* HTTP Status Type */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">Redirect Type</label>
              <select
                value={statusCode}
                onChange={(e) => setStatusCode(Number(e.target.value) as 301 | 302 | 410)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white font-bold focus:outline-none cursor-pointer"
              >
                <option value={301}>301 Permanent</option>
                <option value={302}>302 Temporary</option>
                <option value={410}>410 Gone (Removed)</option>
              </select>
            </div>

            {/* Target URL */}
            <div className="md:col-span-5 space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
                {statusCode === 410 ? "Target URL (Not used for 410 Gone)" : "Destination / Target URL (যেখানে নিয়ে যাবে) *"}
              </label>
              <input
                type="text"
                value={statusCode === 410 ? "" : targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                disabled={statusCode === 410}
                placeholder="/news বা /bangladesh-gold-price বা https://..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none font-mono disabled:opacity-40"
                required={statusCode !== 410}
              />
            </div>
          </div>

          {/* Quick Destination Presets */}
          {statusCode !== 410 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-400 mr-1">Quick Targets:</span>
              {TARGET_PRESETS.map((preset) => (
                <button
                  key={preset.path}
                  type="button"
                  onClick={() => setTargetUrl(preset.path)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    targetUrl === preset.path
                      ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                      : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600"
                  }`}
                >
                  {preset.label} ({preset.path})
                </button>
              ))}
            </div>
          )}

          {/* Note & Checkboxes */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-6 space-y-1">
              <label className="block text-xs font-bold text-slate-400">Note / Reason (Optional)</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Redirect removed article to Bangladesh gold rate page"
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-6 flex flex-wrap items-center gap-5 pt-2 md:pt-5">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={matchTrailingSlash}
                  onChange={(e) => setMatchTrailingSlash(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-950 text-amber-500 focus:ring-amber-500"
                />
                <span>Match trailing slash (/path &amp; /path/)</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
                />
                <span>Active Immediately</span>
              </label>
            </div>
          </div>

          {/* Live Preview & Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
            <div className="text-xs font-mono text-slate-400 flex flex-wrap items-center gap-1.5">
              <span className="text-slate-500">Preview:</span>
              <span className="text-slate-200">{sourcePath.trim() ? (sourcePath.trim().startsWith("/") ? sourcePath.trim() : `/${sourcePath.trim()}`) : "/source-path"}</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 font-bold text-[10px]">
                HTTP {statusCode}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-emerald-400">
                {statusCode === 410 ? "410 Gone (Deindex)" : targetUrl || "/target"}
              </span>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSaving ? "Saving..." : editingId ? "Update Redirect Rule" : "Add & Activate Redirect"}</span>
            </button>
          </div>
        </form>

        {/* Quick Search Console Presets */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Quick Fill: Search Console Deleted News URLs (ক্লিক করলেই ফর্মে বসে যাবে)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_GSC_SUGGESTIONS.map((sug) => {
              const alreadyAdded = rules.some((r) => r.sourcePath === sug.sourcePath);
              return (
                <button
                  key={sug.sourcePath}
                  type="button"
                  onClick={() => handleApplySuggestion(sug)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-mono border flex items-center gap-1.5 cursor-pointer transition-colors ${
                    alreadyAdded
                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                      : "bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700"
                  }`}
                >
                  <span>{sug.sourcePath}</span>
                  <ArrowRight className="w-3 h-3 text-amber-400" />
                  <span className="text-amber-300 font-bold">{sug.targetUrl}</span>
                  {alreadyAdded && <span className="text-[10px] font-sans font-bold text-emerald-400">(Saved)</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Redirects Rules Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search source path, target URL, or notes..."
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl pl-10 pr-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["ALL", "ACTIVE", "301", "302", "410"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilterType(f)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                  filterType === f
                    ? "bg-amber-500 text-slate-950 border-amber-500"
                    : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                }`}
              >
                {f === "ALL" ? "All Rules" : f === "ACTIVE" ? "Active Only" : `HTTP ${f}`}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading URL redirect rules...</div>
        ) : filteredRules.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
            No redirect rules match your search or filter.
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950 border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Source Path</th>
                  <th className="py-3 px-4">Destination URL</th>
                  <th className="py-3 px-4 text-center">Hits</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-xs">
                {filteredRules.map((rule) => {
                  const badgeCls =
                    rule.statusCode === 301
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : rule.statusCode === 302
                      ? "bg-sky-500/15 text-sky-400 border-sky-500/30"
                      : "bg-rose-500/15 text-rose-400 border-rose-500/30";
                  return (
                    <tr key={rule.id} className="hover:bg-slate-950/60 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-md font-mono font-bold text-[11px] border ${badgeCls}`}>
                          {rule.statusCode}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-200 max-w-[260px]">
                        <div className="truncate font-semibold" title={rule.sourcePath}>
                          {rule.sourcePath}
                        </div>
                        {rule.note && (
                          <div className="text-[10px] font-sans text-slate-500 truncate mt-0.5" title={rule.note}>
                            {rule.note}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-amber-300 max-w-[260px]">
                        <div className="truncate" title={rule.targetUrl || "410 Gone"}>
                          {rule.statusCode === 410 ? "410 Gone (No Target)" : rule.targetUrl}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-slate-300">{rule.hits || 0}</td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleEnabled(rule)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer transition-colors ${
                            rule.enabled
                              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                              : "bg-slate-800 text-slate-400 border-slate-700 hover:text-white"
                          }`}
                        >
                          {rule.enabled ? "Active" : "Paused"}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={rule.sourcePath}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Test Redirect in New Tab"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleEditRule(rule)}
                            title="Edit Redirect Rule"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 cursor-pointer transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === rule.id ? (
                            <div className="inline-flex items-center gap-1 bg-rose-500/15 border border-rose-500/30 rounded-lg px-2 py-0.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteRule(rule.id)}
                                className="text-[10px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[10px] font-bold text-slate-400 hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(rule.id)}
                              title="Delete Redirect Rule"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import {
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  Settings,
  ShieldCheck,
  Play,
  Pause,
  RefreshCw,
  Search,
  Filter,
  Database,
  Server,
  Bell,
  ArrowUpRight,
  ArrowDownRight,
  ExternalLink,
  Layers,
  AlertTriangle,
  Zap,
  Check,
  X,
  Sliders,
  BarChart2,
  FileText
} from "lucide-react";
import { AdminAutomationService, DashboardMetrics, ProviderAdminDetail, NotificationChannelStatus } from "../automation/services/AdminAutomationService";
import { CountryCode, KaratType } from "../automation/types";
import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";
import CountryFlag from "./CountryFlag";

interface AutomationManagerProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function AutomationManager({ onNavigateToScreen }: AutomationManagerProps) {
  const adminService = AdminAutomationService.getInstance();

  const [activeTab, setActiveTab] = useState<"overview" | "logs" | "history" | "health" | "notifications">("overview");
  const [metrics, setMetrics] = useState<DashboardMetrics>(() => adminService.getDashboardMetrics());
  const [providers, setProviders] = useState<ProviderAdminDetail[]>(() => adminService.getProviderDetails());
  const [selectedProvider, setSelectedProvider] = useState<ProviderAdminDetail | null>(null);

  // Settings Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedInterval, setSelectedInterval] = useState<number>(metrics.intervalMinutes);
  const [maxConcurrent, setMaxConcurrent] = useState<number>(5);

  // Logs Filter State
  const [logsCountryFilter, setLogsCountryFilter] = useState<string>("ALL");
  const [logsLevelFilter, setLogsLevelFilter] = useState<string>("ALL");
  const [logsSearchTerm, setLogsSearchTerm] = useState<string>("");
  const [logsList, setLogsList] = useState<any[]>([]);

  // Price History State
  const [historyCountryFilter, setHistoryCountryFilter] = useState<string>("ALL");
  const [historyList, setHistoryList] = useState<any[]>([]);

  // Notifications State
  const [notificationsList, setNotificationsList] = useState<NotificationChannelStatus[]>([]);

  // Global UI State
  const [isSyncingGlobal, setIsSyncingGlobal] = useState(false);
  const [syncingProviderCode, setSyncingProviderCode] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Poll metrics every 3 seconds for live monitoring
  useEffect(() => {
    const refreshData = () => {
      const updatedMetrics = adminService.getDashboardMetrics();
      setMetrics(updatedMetrics);

      const updatedProviders = adminService.getProviderDetails();
      setProviders(updatedProviders);

      if (selectedProvider) {
        const refreshedSelected = updatedProviders.find((p) => p.countryCode === selectedProvider.countryCode);
        if (refreshedSelected) setSelectedProvider(refreshedSelected);
      }

      setLogsList(adminService.getLogs(50, logsCountryFilter, logsLevelFilter, logsSearchTerm));
      setHistoryList(adminService.getPriceHistory(historyCountryFilter as CountryCode, 30));
      setNotificationsList(adminService.getNotificationChannels());
    };

    refreshData();

    if (!autoRefresh) return;
    const interval = setInterval(refreshData, 3000);
    return () => clearInterval(interval);
  }, [autoRefresh, logsCountryFilter, logsLevelFilter, logsSearchTerm, historyCountryFilter, selectedProvider]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleGlobalSync = async () => {
    setIsSyncingGlobal(true);
    triggerToast("⚡ Initiating Global Gold Price Synchronization for all providers...");
    try {
      const res = await adminService.triggerManualSync();
      setIsSyncingGlobal(false);
      setMetrics(adminService.getDashboardMetrics());
      setProviders(adminService.getProviderDetails());
      triggerToast(`✅ ${res.message}`);
    } catch (err: any) {
      setIsSyncingGlobal(false);
      triggerToast(`❌ Global Sync Error: ${err?.message || err}`);
    }
  };

  const handleSingleProviderSync = async (countryCode: CountryCode) => {
    setSyncingProviderCode(countryCode);
    triggerToast(`⚡ Syncing gold prices for ${countryCode}...`);
    try {
      const res = await adminService.triggerManualSync(countryCode);
      setSyncingProviderCode(null);
      setMetrics(adminService.getDashboardMetrics());
      setProviders(adminService.getProviderDetails());
      triggerToast(`✅ ${res.message}`);
    } catch (err: any) {
      setSyncingProviderCode(null);
      triggerToast(`❌ Sync Error for ${countryCode}: ${err?.message || err}`);
    }
  };

  const handleToggleProvider = (countryCode: CountryCode, currentDisabled: boolean) => {
    adminService.toggleProviderState(countryCode, !currentDisabled);
    setProviders(adminService.getProviderDetails());
    setMetrics(adminService.getDashboardMetrics());
    triggerToast(`Provider ${countryCode} has been ${!currentDisabled ? "DISABLED" : "ENABLED"}.`);
  };

  const handleClearCache = () => {
    const res = adminService.clearAllCaches();
    triggerToast(`🗑️ ${res.message}`);
  };

  const handleRunValidation = () => {
    const res = adminService.runValidationChecks();
    triggerToast(`🔍 Health Validation: Checked ${res.details.length} providers successfully.`);
  };

  const handleSaveSettings = () => {
    adminService.updateSchedulerSettings(selectedInterval as any, 15000, maxConcurrent);
    setMetrics(adminService.getDashboardMetrics());
    setIsSettingsOpen(false);
    triggerToast(`⚙️ Scheduler settings saved! Interval set to ${selectedInterval} minutes.`);
  };

  const handleToggleNotificationChannel = (id: string, currentEnabled: boolean) => {
    adminService.toggleNotificationChannel(id, !currentEnabled);
    setNotificationsList(adminService.getNotificationChannels());
    triggerToast(`Notification channel ${id} updated.`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-16">
      {/* Toast Alert Banner */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900/95 border border-amber-500/30 text-slate-100 px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 backdrop-blur-md animate-in fade-in slide-in-from-top-3">
          <Zap className="w-5 h-5 text-amber-400 shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="ml-auto text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Control Center Navbar / Header */}
      <div className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                <Server className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-slate-100 tracking-tight">Automation Control Center</h1>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    ENTERPRISE v3.4
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Real-time multi-country gold rate crawler, validation pipeline, and database sync engine
                </p>
              </div>
            </div>

            {/* Top Action Bar */}
            <div className="flex items-center flex-wrap gap-2.5">
              <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>CSRF Protected</span>
              </div>

              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition flex items-center gap-1.5 ${
                  autoRefresh
                    ? "bg-slate-800 text-emerald-400 border-emerald-500/30"
                    : "bg-slate-800/50 text-slate-400 border-slate-700 hover:text-slate-200"
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${autoRefresh ? "animate-spin" : ""}`} />
                {autoRefresh ? "Live Monitoring ON" : "Live Monitoring OFF"}
              </button>

              <button
                onClick={handleClearCache}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium transition flex items-center gap-1.5"
              >
                <Database className="w-3.5 h-3.5 text-amber-400" />
                Clear Cache
              </button>

              <button
                onClick={() => setIsSettingsOpen(true)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium transition flex items-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5 text-blue-400" />
                Settings
              </button>

              <button
                onClick={handleGlobalSync}
                disabled={isSyncingGlobal}
                className="px-4 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-semibold rounded-lg text-xs shadow-lg shadow-amber-500/10 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <Zap className={`w-4 h-4 ${isSyncingGlobal ? "animate-bounce" : ""}`} />
                {isSyncingGlobal ? "Syncing All..." : "Run All Sync"}
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 mt-6 border-b border-slate-800 text-xs font-medium overflow-x-auto pb-px">
            <button
              onClick={() => setActiveTab("overview")}
              className={`px-4 py-2.5 rounded-t-lg border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                activeTab === "overview"
                  ? "border-amber-400 text-amber-400 bg-slate-800/40"
                  : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20"
              }`}
            >
              <Layers className="w-4 h-4" />
              Overview & Providers
            </button>

            <button
              onClick={() => setActiveTab("logs")}
              className={`px-4 py-2.5 rounded-t-lg border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                activeTab === "logs"
                  ? "border-amber-400 text-amber-400 bg-slate-800/40"
                  : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20"
              }`}
            >
              <FileText className="w-4 h-4" />
              Automation Logs
            </button>

            <button
              onClick={() => setActiveTab("history")}
              className={`px-4 py-2.5 rounded-t-lg border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                activeTab === "history"
                  ? "border-amber-400 text-amber-400 bg-slate-800/40"
                  : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20"
              }`}
            >
              <Clock className="w-4 h-4" />
              Price Change History
            </button>

            <button
              onClick={() => setActiveTab("health")}
              className={`px-4 py-2.5 rounded-t-lg border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                activeTab === "health"
                  ? "border-amber-400 text-amber-400 bg-slate-800/40"
                  : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20"
              }`}
            >
              <BarChart2 className="w-4 h-4" />
              Health & Performance
            </button>

            <button
              onClick={() => setActiveTab("notifications")}
              className={`px-4 py-2.5 rounded-t-lg border-b-2 transition flex items-center gap-2 whitespace-nowrap ${
                activeTab === "notifications"
                  ? "border-amber-400 text-amber-400 bg-slate-800/40"
                  : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/20"
              }`}
            >
              <Bell className="w-4 h-4" />
              Notification Channels
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* TAB 1: OVERVIEW & PROVIDER STATUS */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* 4 Main Executive Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Total & Active Providers */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 shadow-sm relative overflow-hidden">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Total Providers</span>
                  <Server className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-100">{metrics.totalProviders}</span>
                  <span className="text-xs font-medium text-emerald-400">({metrics.onlineProviders} Online)</span>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full"
                      style={{ width: `${(metrics.onlineProviders / (metrics.totalProviders || 1)) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {Math.round((metrics.onlineProviders / (metrics.totalProviders || 1)) * 100)}%
                  </span>
                </div>
              </div>

              {/* Card 2: Jobs & Queue Status */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Queue & Workers</span>
                  <Activity className="w-4 h-4 text-amber-400" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-100">{metrics.runningJobs}</span>
                  <span className="text-xs text-slate-400">Running Jobs</span>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800 pt-2">
                  <span>Scheduler Lock:</span>
                  <span className={`font-mono font-medium ${metrics.schedulerLocked ? "text-amber-400" : "text-emerald-400"}`}>
                    {metrics.schedulerLocked ? "LOCKED (Active)" : "FREE (Idle)"}
                  </span>
                </div>
              </div>

              {/* Card 3: Today's Sync Volume */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Sync Volume</span>
                  <CheckCircle2 className="w-4 h-4 text-blue-400" />
                </div>
                <div className="flex items-baseline gap-3">
                  <div>
                    <span className="text-2xl font-bold text-emerald-400">{metrics.todaySuccessfulSyncs}</span>
                    <span className="text-[10px] text-slate-400 ml-1">Passed</span>
                  </div>
                  <div>
                    <span className="text-2xl font-bold text-rose-400">{metrics.todayFailedSyncs}</span>
                    <span className="text-[10px] text-slate-400 ml-1">Failed</span>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800 pt-2">
                  <span>Interval:</span>
                  <span className="font-semibold text-slate-200">Every {metrics.intervalMinutes} mins</span>
                </div>
              </div>

              {/* Card 4: Next Scheduled Run */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Next Sync Cycle</span>
                  <Clock className="w-4 h-4 text-purple-400" />
                </div>
                <div className="text-sm font-semibold text-slate-200 truncate">
                  {metrics.nextScheduledUpdateIso ? new Date(metrics.nextScheduledUpdateIso).toLocaleTimeString() : "Scheduled"}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                  Last Run: {metrics.lastGlobalUpdateIso ? new Date(metrics.lastGlobalUpdateIso).toLocaleTimeString() : "Just now"}
                </p>
                <div className="mt-2.5 flex items-center gap-1 text-[11px] text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>Auto Scheduler Engine Active</span>
                </div>
              </div>
            </div>

            {/* Provider Status Table */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                    <Server className="w-5 h-5 text-amber-400" />
                    Country Provider Health & Status
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Independent providers for Bangladesh, USA, India, Pakistan, Saudi Arabia & global sources
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRunValidation}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700 transition flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Run Health Validation
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950/80 uppercase tracking-wider text-[11px] font-semibold text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-3.5 px-4">Country & Code</th>
                      <th className="py-3.5 px-4">Source Provider</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Health Score</th>
                      <th className="py-3.5 px-4">Last Success</th>
                      <th className="py-3.5 px-4">Latency</th>
                      <th className="py-3.5 px-4">Latest Gram Rate</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {providers.map((p) => {
                      const isSyncingThis = syncingProviderCode === p.countryCode;

                      let statusBadge = (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5 w-max">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                          Online
                        </span>
                      );

                      if (p.isDisabled) {
                        statusBadge = (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700 flex items-center gap-1.5 w-max">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                            Disabled
                          </span>
                        );
                      } else if (p.status === "Running" || isSyncingThis) {
                        statusBadge = (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1.5 w-max">
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            Running
                          </span>
                        );
                      } else if (p.status === "Failed") {
                        statusBadge = (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center gap-1.5 w-max">
                            <AlertTriangle className="w-3 h-3" />
                            Failed ({p.retryCount}/3)
                          </span>
                        );
                      }

                      // Extract 22k or 24k rate for display
                      const sampleRate = p.currentRates?.["22k"] || p.currentRates?.["24k"] || 0;

                      return (
                        <tr key={p.countryCode} className="hover:bg-slate-800/40 transition">
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2.5">
                              <CountryFlag code={p.countryCode} className="w-6 h-4 rounded shadow-sm shrink-0" />
                              <div>
                                <div className="font-bold text-slate-100 text-sm">{p.countryName}</div>
                                <div className="text-[10px] text-slate-400 font-mono">{p.countryCode}</div>
                              </div>
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <div className="text-slate-200 font-semibold">{p.providerName}</div>
                            <a
                              href={p.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-amber-400/80 hover:text-amber-400 flex items-center gap-1 mt-0.5"
                            >
                              <span>Official Portal</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </td>

                          <td className="py-4 px-4">{statusBadge}</td>

                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-slate-800 rounded-full h-2 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    p.healthScore >= 90 ? "bg-emerald-400" : p.healthScore >= 60 ? "bg-amber-400" : "bg-rose-500"
                                  }`}
                                  style={{ width: `${p.healthScore}%` }}
                                ></div>
                              </div>
                              <span className="font-mono text-xs font-bold text-slate-200">{p.healthScore}%</span>
                            </div>
                          </td>

                          <td className="py-4 px-4 text-slate-300">
                            {p.lastSuccessIso ? new Date(p.lastSuccessIso).toLocaleTimeString() : "N/A"}
                          </td>

                          <td className="py-4 px-4 font-mono text-slate-300">
                            <span className="px-2 py-0.5 bg-slate-800 rounded text-[11px] border border-slate-700">
                              {p.lastResponseTimeMs} ms
                            </span>
                          </td>

                          <td className="py-4 px-4 font-mono font-bold text-amber-400">
                            {sampleRate > 0 ? sampleRate.toLocaleString() : "Synced"}
                          </td>

                          <td className="py-4 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleSingleProviderSync(p.countryCode)}
                                disabled={isSyncingThis || p.isDisabled}
                                className="px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg text-xs font-semibold transition flex items-center gap-1 disabled:opacity-40"
                              >
                                <Zap className={`w-3 h-3 ${isSyncingThis ? "animate-spin" : ""}`} />
                                Sync
                              </button>

                              <button
                                onClick={() => setSelectedProvider(p)}
                                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium transition"
                              >
                                Details
                              </button>

                              <button
                                onClick={() => handleToggleProvider(p.countryCode, p.isDisabled)}
                                className={`p-1.5 rounded-lg border transition ${
                                  p.isDisabled
                                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20"
                                }`}
                                title={p.isDisabled ? "Enable Provider" : "Disable Provider"}
                              >
                                {p.isDisabled ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AUTOMATION LOGS */}
        {activeTab === "logs" && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-amber-400" />
                  Real-time Central Log Console
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Searchable, filterable audit trails from provider workers, converters, and sync engine
                </p>
              </div>

              {/* Filters Bar */}
              <div className="flex items-center flex-wrap gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={logsSearchTerm}
                    onChange={(e) => setLogsSearchTerm(e.target.value)}
                    placeholder="Search logs..."
                    className="bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400 w-48"
                  />
                </div>

                <select
                  value={logsCountryFilter}
                  onChange={(e) => setLogsCountryFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  <option value="ALL">All Countries</option>
                  {Object.keys(COUNTRY_SEO_CONFIGS).map((code) => {
                    const cfg = COUNTRY_SEO_CONFIGS[code];
                    return (
                      <option key={code} value={code}>
                        {cfg.name} ({code})
                      </option>
                    );
                  })}
                </select>

                <select
                  value={logsLevelFilter}
                  onChange={(e) => setLogsLevelFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                >
                  <option value="ALL">All Levels</option>
                  <option value="INFO">INFO</option>
                  <option value="WARN">WARN</option>
                  <option value="ERROR">ERROR</option>
                </select>
              </div>
            </div>

            {/* Log Stream Terminal Container */}
            <div className="bg-slate-950 rounded-xl border border-slate-800/80 p-4 font-mono text-xs overflow-x-auto max-h-[500px]">
              {logsList.length === 0 ? (
                <div className="text-slate-500 text-center py-8">No log entries matched your search criteria.</div>
              ) : (
                <div className="space-y-1.5">
                  {logsList.map((log, idx) => {
                    let levelColor = "text-blue-400 bg-blue-500/10 border-blue-500/20";
                    if (log.level === "WARN") levelColor = "text-amber-400 bg-amber-500/10 border-amber-500/20";
                    if (log.level === "ERROR") levelColor = "text-rose-400 bg-rose-500/10 border-rose-500/20";

                    return (
                      <div key={idx} className="flex items-start gap-3 py-1 hover:bg-slate-900/50 rounded px-2 transition">
                        <span className="text-slate-500 text-[11px] shrink-0">
                          {new Date(log.timestampIso).toLocaleTimeString()}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold uppercase shrink-0 ${levelColor}`}>
                          {log.level}
                        </span>
                        <span className="text-amber-400 font-semibold shrink-0">[{log.scope || log.module || "SYSTEM"}]</span>
                        <span className="text-slate-300 break-all">{log.message}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PRICE CHANGE HISTORY */}
        {activeTab === "history" && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-400" />
                  Synchronized Price Audit History
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Historical rate updates committed into database by DatabaseSyncEngine
                </p>
              </div>

              <select
                value={historyCountryFilter}
                onChange={(e) => setHistoryCountryFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                <option value="ALL">All Countries</option>
                {Object.keys(COUNTRY_SEO_CONFIGS).map((code) => {
                  const cfg = COUNTRY_SEO_CONFIGS[code];
                  return (
                    <option key={code} value={code}>
                      {cfg.name} ({code})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 uppercase tracking-wider text-[11px] font-semibold text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Country & Karat</th>
                    <th className="py-3 px-4">Currency</th>
                    <th className="py-3 px-4">Old Price (Gram)</th>
                    <th className="py-3 px-4">New Price (Gram)</th>
                    <th className="py-3 px-4">Difference</th>
                    <th className="py-3 px-4">% Change</th>
                    <th className="py-3 px-4">Updated At</th>
                    <th className="py-3 px-4">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium">
                  {historyList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-slate-500">
                        No historical price record found.
                      </td>
                    </tr>
                  ) : (
                    historyList.map((item, i) => {
                      const isUp = item.differenceAmount >= 0;
                      return (
                        <tr key={item.id || i} className="hover:bg-slate-800/30">
                          <td className="py-3 px-4 font-bold text-slate-200">
                            {item.countryCode} - {item.karat}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-400">{item.currency}</td>
                          <td className="py-3 px-4 font-mono">{item.oldPricePerGram.toLocaleString()}</td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-100">{item.newPricePerGram.toLocaleString()}</td>
                          <td className={`py-3 px-4 font-mono font-semibold ${isUp ? "text-emerald-400" : "text-rose-400"}`}>
                            {isUp ? `+${item.differenceAmount}` : item.differenceAmount}
                          </td>
                          <td className={`py-3 px-4 font-mono font-semibold ${isUp ? "text-emerald-400" : "text-rose-400"}`}>
                            {isUp ? `+${item.percentageChange}%` : `${item.percentageChange}%`}
                          </td>
                          <td className="py-3 px-4 text-slate-400">{new Date(item.updatedAtIso).toLocaleString()}</td>
                          <td className="py-3 px-4 text-slate-400 text-[11px]">{item.source}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: HEALTH & PERFORMANCE */}
        {activeTab === "health" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-amber-400" />
                Provider Health Score Distribution
              </h2>

              <div className="space-y-4 pt-2">
                {providers.map((p) => (
                  <div key={p.countryCode} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-200">{p.countryName} ({p.countryCode})</span>
                      <span className="font-mono text-amber-400">{p.healthScore}%</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          p.healthScore >= 90 ? "bg-emerald-400" : p.healthScore >= 60 ? "bg-amber-400" : "bg-rose-500"
                        }`}
                        style={{ width: `${p.healthScore}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-400" />
                Response Latency Benchmark
              </h2>

              <div className="space-y-3 pt-2">
                {providers.map((p) => (
                  <div key={p.countryCode} className="flex items-center justify-between p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
                    <div className="flex items-center gap-2.5">
                      <CountryFlag code={p.countryCode} className="w-5 h-3.5 rounded" />
                      <span className="text-xs font-bold text-slate-200">{p.countryName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-slate-400">{p.providerName}</span>
                      <span className="px-2.5 py-1 bg-slate-800 rounded-lg text-xs font-mono font-bold text-emerald-400 border border-slate-700">
                        {p.lastResponseTimeMs} ms
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: NOTIFICATION CHANNELS */}
        {activeTab === "notifications" && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-400" />
                Event Hook Notification Channels
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Configured outbound notification targets for Provider Failures, Price Spike Alerts, and System Reports
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {notificationsList.map((chan) => (
                <div key={chan.id} className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-200">{chan.name}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-800 text-amber-400 border border-slate-700">
                        {chan.type}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-400">{chan.destination}</p>
                  </div>

                  <button
                    onClick={() => handleToggleNotificationChannel(chan.id, chan.enabled)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      chan.enabled
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        : "bg-slate-800 text-slate-400 border-slate-700"
                    }`}
                  >
                    {chan.enabled ? "Active" : "Disabled"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Provider Details Drawer / Modal */}
      {selectedProvider && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <CountryFlag code={selectedProvider.countryCode} className="w-8 h-5 rounded" />
                <div>
                  <h3 className="text-lg font-bold text-slate-100">{selectedProvider.countryName} Provider Details</h3>
                  <p className="text-xs text-slate-400 font-mono">{selectedProvider.providerName}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedProvider(null)}
                className="text-slate-400 hover:text-slate-200 p-1 bg-slate-800 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-400">Official Source URL:</span>
                <a
                  href={selectedProvider.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block font-mono text-amber-400 hover:underline truncate"
                >
                  {selectedProvider.sourceUrl}
                </a>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-400">Health Score:</span>
                <div className="font-bold text-slate-100">{selectedProvider.healthScore}%</div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-400">Timeout / Retries:</span>
                <div className="font-mono text-slate-200">{selectedProvider.timeoutMs / 1000}s limit / Max 3 retries</div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-400">Schedule Interval:</span>
                <div className="font-mono text-slate-200">Every {selectedProvider.intervalMinutes} Minutes</div>
              </div>
            </div>

            {/* Current Rates */}
            {selectedProvider.currentRates && Object.keys(selectedProvider.currentRates).length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Current Gold Rate Snapshot</h4>
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(selectedProvider.currentRates).map(([karat, price]) => (
                    <div key={karat} className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-center">
                      <div className="text-[10px] font-bold uppercase text-slate-400">{karat}</div>
                      <div className="text-sm font-bold text-amber-400 font-mono mt-0.5">{price.toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  handleSingleProviderSync(selectedProvider.countryCode);
                  setSelectedProvider(null);
                }}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
              >
                <Zap className="w-4 h-4" />
                Sync {selectedProvider.countryCode} Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Sliders className="w-5 h-5 text-amber-400" />
                Scheduler & System Settings
              </h3>
              <button onClick={() => setIsSettingsOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-slate-300 font-semibold">Scheduler Interval</label>
                <select
                  value={selectedInterval}
                  onChange={(e) => setSelectedInterval(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-400"
                >
                  <option value={15}>15 Minutes</option>
                  <option value={30}>30 Minutes</option>
                  <option value={60}>1 Hour (Default)</option>
                  <option value={120}>2 Hours</option>
                  <option value={360}>6 Hours</option>
                  <option value={720}>12 Hours</option>
                  <option value={1440}>24 Hours</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-semibold">Max Concurrent Worker Jobs</label>
                <input
                  type="number"
                  value={maxConcurrent}
                  onChange={(e) => setMaxConcurrent(Number(e.target.value))}
                  min={1}
                  max={10}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-400 font-mono"
                />
              </div>

              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[11px] text-slate-400 font-semibold">Security Token & Policy</span>
                <p className="text-[10px] text-slate-500 font-mono break-all">{adminService.getCsrfToken()}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSettings}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

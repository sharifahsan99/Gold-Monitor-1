import React, { useState } from "react";
import { initialCountries, newsArticles } from "../data";

interface AnalyticsDashboardProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function AnalyticsDashboard({ onNavigateToScreen }: AnalyticsDashboardProps) {
  const [activeTab, setActiveTab] = useState("Executive Summary");
  const [showNotification, setShowNotification] = useState<string | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState("Last 30 Days");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const triggerNotification = (msg: string) => {
    setShowNotification(msg);
    setTimeout(() => {
      setShowNotification(null);
    }, 3000);
  };

  return (
    <div className="flex font-body-md text-on-surface bg-background min-h-screen relative overflow-hidden">
      {/* Developer notice toast */}
      {showNotification && (
        <div className="fixed top-20 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 border border-primary-container/20 animate-in fade-in slide-in-from-top-4">
          <span className="material-symbols-outlined text-primary-container">info</span>
          <span className="font-semibold text-sm">{showNotification}</span>
        </div>
      )}

      {/* SideNavBar Integration */}
      <aside className="fixed left-0 top-0 h-screen w-64 flex flex-col bg-surface-container-lowest border-r border-outline-variant z-30 shrink-0">
        <div className="p-md flex items-center gap-xs">
          <span className="material-symbols-outlined text-primary text-[32px] fill">toll</span>
          <div className="flex flex-col">
            <span className="font-headline-md text-lg font-bold text-primary">GoldMonitor.org</span>
            <span className="font-label-caps text-[9px] text-secondary uppercase tracking-widest">Enterprise BI Suite</span>
          </div>
        </div>

        <nav className="flex-1 mt-6 px-sm space-y-1 overflow-y-auto custom-scrollbar">
          {[
            { id: "Executive Summary", icon: "dashboard", screen: "dashboard" },
            { id: "Market Indices", icon: "trending_up", screen: "prices" },
            { id: "Institutional Flow", icon: "account_balance", screen: "price_manager" },
            { id: "Risk Analytics", icon: "security", screen: "users" },
            { id: "Historical Trends", icon: "history", screen: "news" },
            { id: "Report Builder", icon: "summarize", screen: "automation" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                triggerNotification(`Switched tab to ${item.id}`);
              }}
              className={`w-full flex items-center gap-sm px-4 py-3 rounded-xl transition-all duration-200 text-left ${
                activeTab === item.id
                  ? "text-primary font-bold bg-surface-container-low border-r-4 border-primary"
                  : "text-secondary hover:text-on-surface hover:bg-surface-container"
              }`}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span className="font-label-caps text-xs uppercase tracking-wider">{item.id}</span>
            </button>
          ))}
        </nav>

        <div className="px-sm py-md border-t border-outline-variant space-y-2">
          <button 
            onClick={() => triggerNotification("Initiating export of 120 monitored countries...")}
            className="w-full bg-primary-container text-on-primary-container font-headline-md py-3 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-all font-semibold shadow-sm text-sm"
          >
            <span className="material-symbols-outlined text-[18px]">file_download</span>
            <span>Export Global Data</span>
          </button>

          <div className="mt-4">
            <button
              onClick={() => onNavigateToScreen("price_manager")}
              className="w-full flex items-center gap-sm px-4 py-2 rounded-xl text-secondary hover:bg-surface-container text-left"
            >
              <span className="material-symbols-outlined">settings</span>
              <span className="font-label-caps text-xs uppercase tracking-wider">Settings</span>
            </button>
            <button
              onClick={() => onNavigateToScreen("calculator")}
              className="w-full flex items-center gap-sm px-4 py-2 rounded-xl text-secondary hover:bg-surface-container text-left"
            >
              <span className="material-symbols-outlined">help</span>
              <span className="font-label-caps text-xs uppercase tracking-wider">Support</span>
            </button>
          </div>

          <div className="flex items-center gap-3 px-4 py-3 mt-2 border-t border-outline-variant/10">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-border-subtle bg-slate-100">
              <img 
                className="w-full h-full object-cover" 
                alt="Alex Thorne Headshot"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBmBBNbjDyJxue7Iw6EPR703ejqFIu-J-WmqsgUGLKNoodTPGaZH3_KoeTrWHaHa2nw09ka1Xxckw_MzR2PMtMPH6dU66tMz0BOoCopySlhz0XfZMtJQpndJoCGmFSthT7EN41NekLvpy0RvXpUajpWYUi0NDM9jEVf0WRNOunmQiZGlY1XvbxvlkPX1v_XTuZ97mtsh5w1OQCLdfVtQPmIKWKXGvJPpje_WKzHNtX4HWnhz30fxKn0"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold">Alex Thorne</span>
              <span className="text-[11px] text-secondary font-medium">Lead Analyst</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 ml-64 overflow-y-auto h-screen bg-background pb-20 custom-scrollbar">
        {/* TopNavBar Integration */}
        <header className="sticky top-0 w-full z-20 flex justify-between items-center px-gutter h-16 bg-surface border-b border-outline-variant shadow-sm glass-header">
          <div className="flex items-center gap-md">
            <span className="font-headline-md text-xl font-bold text-primary">GoldMonitor BI</span>
            <div className="hidden md:flex items-center bg-surface-container-low px-4 py-1.5 rounded-full border border-outline-variant focus-within:border-primary-container transition-all">
              <span className="material-symbols-outlined text-secondary text-[20px]">search</span>
              <input className="bg-transparent border-none focus:ring-0 text-sm w-64 ml-2" placeholder="Search Markets, Assets, Users..." type="text" />
            </div>
          </div>

          <div className="flex items-center gap-md">
            <nav className="hidden lg:flex gap-6 h-full items-center">
              <button onClick={() => onNavigateToScreen("prices")} className="text-on-surface-variant hover:text-primary font-label-caps text-xs uppercase tracking-wider font-semibold transition-all">Global Markets</button>
              <button onClick={() => onNavigateToScreen("prices")} className="text-primary font-bold border-b-2 border-primary pb-1 font-label-caps text-xs uppercase tracking-wider transition-all">Metals</button>
              <button onClick={() => onNavigateToScreen("prices")} className="text-on-surface-variant hover:text-primary font-label-caps text-xs uppercase tracking-wider font-semibold transition-all">FX Pairs</button>
            </nav>
            <div className="flex items-center gap-2 border-l border-outline-variant pl-6">
              <button onClick={() => triggerNotification("No unread alerts")} className="material-symbols-outlined text-secondary hover:bg-surface-container-high p-2 rounded-full transition-all text-[20px]">notifications</button>
              <button onClick={() => triggerNotification("Downloading XLS reports...")} className="material-symbols-outlined text-secondary hover:bg-surface-container-high p-2 rounded-full transition-all text-[20px]">download</button>
              <button onClick={() => onNavigateToScreen("login")} className="material-symbols-outlined text-secondary hover:bg-surface-container-high p-2 rounded-full transition-all text-[20px]">account_circle</button>
            </div>
          </div>
        </header>

        {/* Dashboard Content Container */}
        <div className="p-gutter space-y-6">
          {/* Dashboard Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="font-headline-xl text-3xl font-extrabold text-on-surface tracking-tight">Analytics Dashboard</h1>
              <p className="font-body-md text-sm text-secondary">Real-time engagement and financial performance tracking.</p>
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <button 
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center bg-white rounded-full border border-outline-variant px-4 py-2 shadow-sm cursor-pointer hover:bg-slate-50 transition-colors"
                >
                  <span className="material-symbols-outlined text-primary text-[18px] mr-2">calendar_today</span>
                  <span className="text-xs font-semibold">{selectedTimeframe}</span>
                  <span className="material-symbols-outlined text-secondary text-[18px] ml-2">expand_more</span>
                </button>
                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-outline-variant rounded-xl shadow-xl z-30 overflow-hidden">
                    {["Today", "Last 7 Days", "Last 30 Days", "Quarter to Date", "Full Year"].map((item) => (
                      <button
                        key={item}
                        onClick={() => {
                          setSelectedTimeframe(item);
                          setIsDropdownOpen(false);
                          triggerNotification(`Timeframe updated to ${item}`);
                        }}
                        className="w-full text-left px-4 py-3 text-xs font-semibold hover:bg-surface-container transition-colors"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button onClick={() => triggerNotification("Share link generated!")} className="bg-white border border-outline px-4 py-2 rounded-full text-xs font-bold hover:bg-surface-container transition-all flex items-center gap-1.5 shadow-sm">
                  <span className="material-symbols-outlined text-[16px]">share</span> Share
                </button>
                <button onClick={() => triggerNotification("Compiling Excel document...")} className="bg-secondary text-white px-4 py-2 rounded-full text-xs font-bold hover:bg-on-surface transition-all flex items-center gap-1.5 shadow-sm">
                  <span className="material-symbols-outlined text-[16px]">table_view</span> Excel
                </button>
                <button onClick={() => triggerNotification("Generating PDF ledger...")} className="bg-primary text-white px-4 py-2 rounded-full text-xs font-bold hover:opacity-90 transition-all flex items-center gap-1.5 shadow-sm">
                  <span className="material-symbols-outlined text-[16px]">picture_as_pdf</span> PDF
                </button>
              </div>
            </div>
          </div>

          {/* Executive KPI Section */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {[
              { id: 1, label: "Active Users", val: "48.2k", chg: "+12%", color: "text-green-600", icon: "person" },
              { id: 2, label: "Sessions", val: "122.9k", chg: "+4%", color: "text-green-600", icon: "timelapse" },
              { id: 3, label: "Page Views", val: "405.1k", chg: "+8%", color: "text-green-600", icon: "visibility" },
              { id: 4, label: "Organic", val: "32.8k", chg: "+15%", color: "text-green-600", icon: "search_check" },
              { id: 5, label: "Avg. Duration", val: "04:12", chg: "-2%", color: "text-red-600", icon: "timer" },
              { id: 6, label: "Revenue ($)", val: "12,450", chg: "+22%", color: "text-green-600", icon: "payments", border: "border-l-4 border-l-primary" },
              { id: 7, label: "RPM", val: "1.82", chg: "+5%", color: "text-green-600", icon: "trending_up" },
            ].map((kpi) => (
              <div key={kpi.id} className={`bg-white p-4 rounded-xl border border-outline-variant card-shadow flex flex-col justify-between ${kpi.border || ""}`}>
                <div className="flex justify-between items-start mb-2">
                  <span className="material-symbols-outlined text-primary text-[18px]">{kpi.icon}</span>
                  <span className={`text-[11px] font-bold ${kpi.color}`}>{kpi.chg}</span>
                </div>
                <div>
                  <span className="text-secondary font-label-caps text-[10px] tracking-wider uppercase block">{kpi.label}</span>
                  <div className="text-xl font-bold font-data-mono tracking-tight tabular mt-0.5">{kpi.val}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Real-Time Pulse Section */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
            {/* Live Now Card */}
            <div className="lg:col-span-4 bg-on-background text-white rounded-xl card-shadow overflow-hidden flex flex-col relative p-6">
              <div className="flex items-center gap-1.5 mb-6">
                <span className="flex h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse"></span>
                <span className="font-label-caps text-xs text-red-500 uppercase tracking-widest font-black">Live Now</span>
              </div>
              <div className="flex-1 flex flex-col justify-center my-4">
                <div className="text-[52px] font-bold font-data-mono leading-none tracking-tight">1,248</div>
                <div className="text-surface-variant text-sm font-medium mt-1">Active Visitors Right Now</div>
              </div>
              <div className="mt-6 space-y-3 pt-4 border-t border-white/10">
                <div className="flex justify-between items-center text-xs">
                  <span className="opacity-80">Gold Price (USD)</span>
                  <span className="font-data-mono text-green-400 font-bold">421 active</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="opacity-80">Dubai Gold Market</span>
                  <span className="font-data-mono text-green-400 font-bold">188 active</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="opacity-80">Historical Data</span>
                  <span className="font-data-mono text-green-400 font-bold">92 active</span>
                </div>
              </div>
            </div>

            {/* Active Session Pulse with World Map */}
            <div className="lg:col-span-8 bg-white rounded-xl border border-outline-variant card-shadow p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-headline-md text-lg text-on-surface">Active Session Pulse</h3>
                <button onClick={() => triggerNotification("Refreshing mapping matrix...")} className="flex items-center gap-1 bg-surface-container rounded-full px-3 py-1 hover:bg-slate-200 transition-colors">
                  <span className="material-symbols-outlined text-[16px]">public</span>
                  <span className="text-[10px] font-black uppercase tracking-wider">Global View</span>
                </button>
              </div>

              <div className="h-64 rounded-xl bg-surface-container-low flex items-center justify-center relative overflow-hidden group">
                <img 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                  alt="Financial World Map Sessions" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCs-t3F4-UCPV9dFeguwrYry1Dd795Wux627hu9_VZWydAOM6V0ExJp_xc30rrCVxua1KyqRcMHS9bp9fnYw727-XRwuE6WdSYHbLQORn0sbPFF5YqBpqkLKlGMqN3IV5TvNcgng683ClEUTE3zieDMeQQsMnnA-0dqpATJ-IyrH3hIqb31jKAJLjBS8LMzPOjzcgO3vhrpM13L55NjysG_Exk2hgR5easMek0ol3A-vzFelV-7P2iD"
                />
                <div className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-sm p-3 rounded-lg border border-outline-variant shadow-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-primary pulse-live"></div>
                    <span className="text-xs font-bold text-on-surface">Concentrated Market Activity</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Performance Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
            {/* Traffic Trajectory */}
            <div className="bg-white rounded-xl border border-outline-variant card-shadow p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-headline-md text-lg">Traffic Trajectory</h3>
                <div className="flex gap-4">
                  <span className="text-xs font-semibold flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-primary"></span> Users</span>
                  <span className="text-xs font-semibold flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-secondary"></span> Sessions</span>
                </div>
              </div>

              <div className="h-64 w-full bg-surface-container-lowest rounded-lg p-2 flex flex-col justify-end border border-slate-50">
                <div className="flex items-end gap-1.5 h-full w-full px-2">
                  {[40, 45, 60, 55, 70, 85, 75, 65, 80, 92, 84, 88].map((val, idx) => (
                    <div 
                      key={idx} 
                      className={`flex-1 rounded-t-sm transition-all duration-300 cursor-pointer ${
                        idx === 9 ? "bg-primary" : "bg-primary/25 hover:bg-primary/60"
                      }`} 
                      style={{ height: `${val}%` }}
                      title={`Metric point: ${val}k`}
                    ></div>
                  ))}
                </div>
                <div className="flex justify-between mt-3 text-[10px] text-secondary font-label-caps uppercase tracking-wider px-2">
                  <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
                </div>
              </div>
            </div>

            {/* SEO Efficiency */}
            <div className="bg-white rounded-xl border border-outline-variant card-shadow p-6 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-headline-md text-lg">SEO Efficiency</h3>
                <button onClick={() => onNavigateToScreen("users")} className="material-symbols-outlined text-secondary hover:bg-slate-100 p-1.5 rounded-full transition-colors">more_vert</button>
              </div>

              <div className="space-y-6">
                <div className="flex justify-between items-end border-b border-outline-variant/30 pb-4">
                  <div>
                    <span className="text-secondary text-xs font-semibold">Organic Clicks</span>
                    <div className="text-2xl font-bold font-data-mono tracking-tight mt-0.5">21,482 <span className="text-green-600 text-sm font-bold">↑</span></div>
                  </div>
                  <div className="w-32 h-10">
                    <svg className="w-full h-full" viewBox="0 0 100 40">
                      <path d="M0,30 Q25,10 50,25 T100,5" fill="none" stroke="#c8a23b" strokeWidth="2.5" strokeLinecap="round"></path>
                    </svg>
                  </div>
                </div>

                <div className="flex justify-between items-end">
                  <div>
                    <span className="text-secondary text-xs font-semibold">Avg. Position</span>
                    <div className="text-2xl font-bold font-data-mono tracking-tight mt-0.5">4.2 <span className="text-green-600 text-sm font-bold">↑</span></div>
                  </div>
                  <div className="w-32 h-10">
                    <svg className="w-full h-full" viewBox="0 0 100 40">
                      <path d="M0,20 Q25,35 50,15 T100,25" fill="none" stroke="#575e70" strokeWidth="2.5" strokeLinecap="round"></path>
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Geographic Intelligence & Ad Engagement */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
            {/* Geographic Table */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-outline-variant card-shadow overflow-hidden flex flex-col justify-between">
              <div className="p-4 border-b border-outline-variant/30 flex justify-between items-center bg-slate-50/50">
                <h3 className="font-headline-md text-base">Top Markets</h3>
                <span className="text-[10px] font-black uppercase text-primary tracking-widest">Last 30 Days</span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-surface-container-low text-secondary text-[10px] font-label-caps uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3 font-bold">Country</th>
                      <th className="px-6 py-3 font-bold">Visitors</th>
                      <th className="px-6 py-3 font-bold">Revenue</th>
                      <th className="px-6 py-3 font-bold">Trend</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm font-medium divide-y divide-outline-variant/10">
                    {[
                      { flag: "🇺🇸", name: "United States", visitors: "12,405", rev: "$4,280", trend: "+12%", color: "text-green-600" },
                      { flag: "🇦🇪", name: "UAE", visitors: "8,122", rev: "$2,950", trend: "+18%", color: "text-green-600" },
                      { flag: "🇬🇧", name: "UK", visitors: "6,980", rev: "$1,840", trend: "-2%", color: "text-red-600" },
                      { flag: "🇮🇳", name: "India", visitors: "5,430", rev: "$940", trend: "+25%", color: "text-green-600" },
                    ].map((row, idx) => (
                      <tr key={idx} className="hover:bg-surface-container/30 transition-colors">
                        <td className="px-6 py-3.5 flex items-center gap-2">
                          <span className="text-lg">{row.flag}</span>
                          <span className="font-semibold text-on-surface">{row.name}</span>
                        </td>
                        <td className="px-6 py-3.5 font-data-mono text-xs tabular">{row.visitors}</td>
                        <td className="px-6 py-3.5 font-data-mono text-xs font-bold tabular">{row.rev}</td>
                        <td className={`px-6 py-3.5 font-bold text-xs ${row.color}`}>{row.trend}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Ad Engagement landing pages */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-outline-variant card-shadow p-6 flex flex-col justify-between">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-headline-md text-base">Top Performing Landing Pages</h3>
                <button onClick={() => onNavigateToScreen("news")} className="bg-primary-container/10 text-primary-container hover:bg-primary-container/20 px-4 py-1.5 rounded-full text-[11px] font-bold transition-all uppercase tracking-wider font-label-caps">View All Pages</button>
              </div>

              <div className="space-y-3">
                {[
                  { path: "/live-gold-prices-today", meta: "Entry: 45.2% • Avg: 3:45m", ctr: "8.4%", conv: "2.1%" },
                  { path: "/market-indices/dubai-spot", meta: "Entry: 22.8% • Avg: 5:12m", ctr: "12.2%", conv: "4.8%" },
                  { path: "/analysis/institutional-gold-forecast", meta: "Entry: 14.5% • Avg: 8:30m", ctr: "15.5%", conv: "9.2%" },
                ].map((page, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 rounded-xl border border-outline-variant/60 hover:border-primary transition-all group cursor-pointer bg-slate-50/10">
                    <div className="flex-1">
                      <div className="text-sm font-bold text-on-surface font-data-mono group-hover:text-primary transition-colors">{page.path}</div>
                      <div className="text-xs text-secondary mt-1">{page.meta}</div>
                    </div>
                    <div className="flex gap-8 items-center text-right">
                      <div>
                        <div className="text-sm font-bold font-data-mono">{page.ctr}</div>
                        <div className="text-[9px] text-secondary font-label-caps font-black uppercase">CTR</div>
                      </div>
                      <div>
                        <div className="text-sm font-bold font-data-mono">{page.conv}</div>
                        <div className="text-[9px] text-secondary font-label-caps font-black uppercase">CONV</div>
                      </div>
                      <span className="material-symbols-outlined text-secondary group-hover:text-primary group-hover:translate-x-1 transition-all">chevron_right</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Device & Alerts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
            {/* Device split */}
            <div className="bg-white rounded-xl border border-outline-variant card-shadow p-6">
              <h3 className="font-headline-md text-base mb-6">Device Split</h3>
              <div className="flex items-center gap-6">
                <div className="relative w-32 h-32 shrink-0">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" fill="none" r="15.915" stroke="#eceef0" strokeWidth="4.5"></circle>
                    <circle cx="18" cy="18" fill="none" r="15.915" stroke="#c8a23b" strokeDasharray="65 35" strokeWidth="4.5"></circle>
                    <circle cx="18" cy="18" fill="none" r="15.915" stroke="#575e70" strokeDasharray="25 75" strokeDashoffset="-65" strokeWidth="4.5"></circle>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center flex-col">
                    <span className="text-lg font-bold font-data-mono">65%</span>
                    <span className="text-[9px] text-secondary font-label-caps uppercase tracking-wider font-bold">Desktop</span>
                  </div>
                </div>
                
                <div className="space-y-3 flex-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
                      <span className="text-xs font-semibold">Desktop</span>
                    </div>
                    <span className="text-xs font-bold font-data-mono">65%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-secondary"></span>
                      <span className="text-xs font-semibold">Mobile</span>
                    </div>
                    <span className="text-xs font-bold font-data-mono">25%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-outline"></span>
                      <span className="text-xs font-semibold">Tablet</span>
                    </div>
                    <span className="text-xs font-bold font-data-mono">10%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Insights & System Alerts */}
            <div className="bg-surface-container-low rounded-xl border border-outline-variant card-shadow p-6 lg:col-span-2">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-headline-md text-base flex items-center gap-1.5 font-bold">
                  <span className="material-symbols-outlined text-amber-600" style={{ fontVariationSettings: "'FILL' 1" }}>tips_and_updates</span>
                  System Insights &amp; Alerts
                </h3>
                <button onClick={() => triggerNotification("Alerts log cleared")} className="text-secondary hover:text-primary transition-colors text-xs font-bold font-label-caps uppercase tracking-wider">Clear All</button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-xl border border-outline-variant flex gap-3 items-start premium-shadow">
                  <div className="p-2 bg-red-50 text-red-600 rounded-lg">
                    <span className="material-symbols-outlined text-[20px]">warning</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-on-surface">Traffic Drop Detected</div>
                    <p className="text-[11px] text-secondary mt-1 leading-relaxed">Organic traffic from EU markets fell by 12% in the last 24h. Investigation recommended.</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-outline-variant flex gap-3 items-start premium-shadow">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                    <span className="material-symbols-outlined text-[20px]">bolt</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-on-surface">SEO Opportunity</div>
                    <p className="text-[11px] text-secondary mt-1 leading-relaxed">High-volume keyword "Gold Bar Purity" is trending. Your ranking jumped from #12 to #4.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Shared Bottom News Ticker Component */}
      <div className="fixed bottom-0 left-64 right-0 h-10 bg-on-background/90 backdrop-blur-md flex items-center z-40 px-md overflow-hidden border-t border-white/5">
        <div className="bg-primary px-3 py-0.5 rounded-sm text-[10px] font-black text-white uppercase mr-6 flex items-center gap-1 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
          Live Market
        </div>
        <div className="flex gap-12 animate-scroll whitespace-nowrap">
          <div className="flex items-center gap-8">
            <span className="text-white/60 font-label-caps text-[11px] uppercase tracking-wider">XAU/USD: <strong className="text-white font-data-mono">2,342.15</strong> <span className="text-green-400 font-bold ml-1">+0.45%</span></span>
            <span className="text-white/60 font-label-caps text-[11px] uppercase tracking-wider">XAG/USD: <strong className="text-white font-data-mono">28.12</strong> <span className="text-red-400 font-bold ml-1">-1.20%</span></span>
            <span className="text-white/60 font-label-caps text-[11px] uppercase tracking-wider">GOLD MCX: <strong className="text-white font-data-mono">71,450</strong> <span className="text-green-400 font-bold ml-1">+0.82%</span></span>
            <span className="text-white/60 font-label-caps text-[11px] uppercase tracking-wider">DXY INDEX: <strong className="text-white font-data-mono">105.12</strong> <span className="text-white/60 ml-1">0.00%</span></span>
          </div>
          {/* Repeat for seamless ticker loop */}
          <div className="flex items-center gap-8">
            <span className="text-white/60 font-label-caps text-[11px] uppercase tracking-wider">XAU/USD: <strong className="text-white font-data-mono">2,342.15</strong> <span className="text-green-400 font-bold ml-1">+0.45%</span></span>
            <span className="text-white/60 font-label-caps text-[11px] uppercase tracking-wider">XAG/USD: <strong className="text-white font-data-mono">28.12</strong> <span className="text-red-400 font-bold ml-1">-1.20%</span></span>
            <span className="text-white/60 font-label-caps text-[11px] uppercase tracking-wider">GOLD MCX: <strong className="text-white font-data-mono">71,450</strong> <span className="text-green-400 font-bold ml-1">+0.82%</span></span>
            <span className="text-white/60 font-label-caps text-[11px] uppercase tracking-wider">DXY INDEX: <strong className="text-white font-data-mono">105.12</strong> <span className="text-white/60 ml-1">0.00%</span></span>
          </div>
        </div>
      </div>
    </div>
  );
}

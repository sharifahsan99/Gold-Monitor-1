import React, { useState, useEffect } from "react";

interface MobileDashboardProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function MobileDashboard({ onNavigateToScreen }: MobileDashboardProps) {
  const [liveSessions, setLiveSessions] = useState(12842);
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveSessions((prev) => prev + Math.floor(Math.random() * 9) - 4);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg(null);
    }, 2500);
  };

  return (
    <div className="bg-background text-on-surface font-body-md min-h-screen flex flex-col relative max-w-md mx-auto border-x border-outline-variant shadow-2xl overflow-hidden pb-24">
      {/* Dev Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 left-12 right-12 z-50 bg-inverse-surface/90 text-inverse-on-surface px-4 py-3 rounded-lg shadow-xl text-center text-xs font-semibold animate-in fade-in slide-in-from-top-2">
          {toastMsg}
        </div>
      )}

      {/* Top Navigation Bar (Mobile Optimized) */}
      <header className="sticky top-0 w-full z-40 bg-surface shadow-sm h-16 flex justify-between items-center px-sm border-b border-outline-variant/30">
        <div className="flex items-center gap-xs">
          <span className="material-symbols-outlined text-primary text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>account_balance</span>
          <span className="font-headline-md text-lg font-bold text-primary tracking-tight">GoldMonitor.org</span>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={() => triggerToast("You have 1 new priority system insight.")}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-container transition-all"
          >
            <span className="material-symbols-outlined text-on-surface-variant text-[22px]">notifications</span>
          </button>
          
          <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-primary-container bg-slate-100 cursor-pointer" onClick={() => onNavigateToScreen("login")}>
            <img 
              className="w-full h-full object-cover" 
              alt="Professional Headshot Avatar"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAfeKwkHt5-iYKsmmNO7B1984TVtqVZ60tf6YjoOBWl1bsZJmruC7AB8PKRfnGhu-Rs_rwaykQU1WCm6akUV5mXpFVxW75i8qM3ooXMLqwu7SaG2uL8KoWZixhS0GD81Owhec771Trt31Quemb7HBWq9ICC5B4hWA3f_61qJk9nniZyb5hp_IhTMYWQKzQmHLuCClfHBKTWjd6W9luuDH-qGdFjcx79AUwfzX_cDIX3HDWzrLc-74ho"
            />
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-grow px-sm py-4 space-y-4 overflow-y-auto custom-scrollbar">
        {/* Live Real-Time Monitor */}
        <section className="w-full p-4 bg-inverse-surface rounded-xl flex items-center justify-between overflow-hidden relative shadow-md">
          <div className="z-10">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2 h-2 rounded-full bg-primary pulse-live"></span>
              <span className="font-label-caps text-primary-fixed uppercase tracking-widest text-[9px] font-black">Live Real-Time Flow</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-headline-lg-mobile text-2xl text-white font-bold tabular-nums" id="live-counter">
                {liveSessions.toLocaleString()}
              </span>
              <span className="font-label-caps text-surface-variant text-[9px] uppercase font-semibold">Active Sessions</span>
            </div>
          </div>
          <div className="opacity-15 z-0 absolute right-[-15px] top-[-10px]">
            <span className="material-symbols-outlined text-[100px] text-primary">monitoring</span>
          </div>
        </section>

        {/* Executive KPIs (Vertical Stack) */}
        <div className="grid grid-cols-1 gap-3">
          {/* Active Users KPI */}
          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-stripe border border-border-subtle">
            <div className="flex justify-between items-start mb-1">
              <span className="font-label-caps text-secondary text-[10px] uppercase tracking-wider font-black">Market Reach</span>
              <span className="text-primary font-bold flex items-center gap-0.5 text-xs">
                <span className="material-symbols-outlined text-[14px]">trending_up</span>
                +14.2%
              </span>
            </div>
            <h3 className="font-headline-md text-xl text-on-surface font-black">428.5k</h3>
            <p className="text-[11px] text-on-surface-variant font-medium">Unique Institutional Logins</p>
            <div className="mt-4 h-6 w-full flex items-end gap-[1.5px]">
              <div className="bg-primary-container h-[40%] flex-1 rounded-t-sm opacity-60"></div>
              <div className="bg-primary-container h-[60%] flex-1 rounded-t-sm opacity-70"></div>
              <div className="bg-primary-container h-[55%] flex-1 rounded-t-sm opacity-80"></div>
              <div className="bg-primary-container h-[85%] flex-1 rounded-t-sm opacity-90"></div>
              <div className="bg-primary h-full flex-1 rounded-t-sm"></div>
            </div>
          </div>

          {/* Revenue KPI */}
          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-stripe border border-border-subtle">
            <div className="flex justify-between items-start mb-1">
              <span className="font-label-caps text-secondary text-[10px] uppercase tracking-wider font-black">Global Flow</span>
              <span className="text-primary font-bold flex items-center gap-0.5 text-xs">
                <span className="material-symbols-outlined text-[14px]">trending_up</span>
                +8.7%
              </span>
            </div>
            <h3 className="font-headline-md text-xl text-on-surface font-black">$12.4M</h3>
            <p className="text-[11px] text-on-surface-variant font-medium">Daily Transacted Value (AU)</p>
            <div className="mt-4 h-6 w-full flex items-end gap-[1.5px]">
              <div className="bg-primary-container h-[70%] flex-1 rounded-t-sm opacity-60"></div>
              <div className="bg-primary-container h-[50%] flex-1 rounded-t-sm opacity-70"></div>
              <div className="bg-primary-container h-[80%] flex-1 rounded-t-sm opacity-80"></div>
              <div className="bg-primary-container h-[65%] flex-1 rounded-t-sm opacity-90"></div>
              <div className="bg-primary h-[90%] flex-1 rounded-t-sm"></div>
            </div>
          </div>
        </div>

        {/* Priority Alerts */}
        <section className="space-y-1.5">
          <h2 className="font-label-caps text-secondary text-[10px] uppercase tracking-widest pl-1 font-black">Priority Intelligence</h2>
          <div class="bg-error-container/20 border-l-4 border-error p-3 rounded-r-xl flex gap-3 items-center shadow-sm">
            <span class="material-symbols-outlined text-error" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
            <div>
              <p class="font-label-caps text-error text-[9px] uppercase font-black tracking-wider">Market Anomaly</p>
              <p class="font-body-md text-on-error-container text-xs leading-tight font-semibold">Flash volatility detected in FX: XAU/USD parity shifts.</p>
            </div>
          </div>
        </section>

        {/* Top Regions List */}
        <section className="space-y-1.5 pt-1">
          <div className="flex justify-between items-end px-1">
            <h2 className="font-label-caps text-secondary text-[10px] uppercase tracking-widest font-black">Global Heatmap</h2>
            <button onClick={() => triggerToast("Rendering global heatmap interactive map...")} className="text-xs font-bold text-primary flex items-center gap-0.5">
              <span>View Map</span>
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </button>
          </div>
          
          <div className="bg-surface-container-lowest rounded-xl shadow-stripe border border-border-subtle overflow-hidden divide-y divide-outline-variant/10">
            {[
              { code: "CH", name: "Switzerland", value: "34,102" },
              { code: "US", name: "United States", value: "28,540" },
              { code: "SG", name: "Singapore", value: "19,228" },
            ].map((reg, idx) => (
              <div key={idx} className="p-3 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-4 bg-slate-100 rounded-sm flex items-center justify-center border border-slate-200">
                    <span className="font-bold text-[8px] text-secondary">{reg.code}</span>
                  </div>
                  <span className="font-body-md font-semibold text-xs text-on-surface">{reg.name}</span>
                </div>
                <span className="font-data-mono text-xs font-bold text-on-surface">
                  {reg.value} <span className="text-primary ml-1">↑</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Insights Banner */}
        <div className="relative rounded-xl h-28 overflow-hidden flex items-center p-4 shadow-md group">
          <div className="absolute inset-0 bg-primary opacity-90 z-0"></div>
          <div 
            className="absolute inset-0 bg-cover bg-center mix-blend-overlay z-0 opacity-40 transition-transform duration-700 group-hover:scale-105" 
            style={{ backgroundImage: "url('https://images.unsplash.com/photo-1618042164219-62c820f10723?auto=format&fit=crop&q=80&w=400')" }}
          ></div>
          <div className="relative z-10 w-2/3">
            <h4 className="text-white font-headline-md text-sm font-bold mb-1">Institutional Sentiment</h4>
            <p className="text-white/80 font-body-md text-[10px] leading-relaxed">Aggregated data suggests a strong bullish turn in precious metals for Q4.</p>
          </div>
          <button 
            onClick={() => triggerToast("Downloading institutional whitepaper...")}
            className="absolute bottom-4 right-4 bg-white w-9 h-9 rounded-full shadow-lg flex items-center justify-center text-primary hover:bg-slate-100 active:scale-95 transition-transform"
          >
            <span className="material-symbols-outlined text-[20px]">download</span>
          </button>
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 w-full max-w-md mx-auto bg-surface-container-lowest h-20 px-3 flex items-center justify-between z-30 shadow-[0_-4px_12px_rgba(0,0,0,0.03)] rounded-t-3xl border-t border-outline-variant/30">
        {[
          { id: "Dashboard", icon: "dashboard" },
          { id: "Analytics", icon: "trending_up" },
          { id: "Reports", icon: "summarize" },
          { id: "Settings", icon: "settings" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              triggerToast(`Navigating to ${tab.id}`);
            }}
            className={`flex flex-col items-center gap-1 transition-all ${
              activeTab === tab.id ? "text-primary" : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <div className={`w-12 h-8 rounded-full flex items-center justify-center transition-colors ${
              activeTab === tab.id ? "bg-secondary-container/30" : "bg-transparent"
            }`}>
              <span className="material-symbols-outlined" style={{ fontVariationSettings: activeTab === tab.id ? "'FILL' 1" : "'FILL' 0" }}>{tab.icon}</span>
            </div>
            <span className="font-label-caps text-[9px] font-black uppercase tracking-wider">{tab.id}</span>
          </button>
        ))}
      </nav>

      {/* Breaking News Ticker (Floating Glass) */}
      <div className="fixed bottom-24 left-3 right-3 h-8 glass-ticker rounded-full z-40 overflow-hidden flex items-center shadow-lg pointer-events-none border border-white/10">
        <div className="bg-primary px-3 h-full flex items-center">
          <span className="font-label-caps text-white text-[9px] font-black tracking-widest uppercase">LIVE</span>
        </div>
        <div className="flex-1 overflow-hidden">
          <div className="whitespace-nowrap inline-block animate-marquee pl-4">
            <span className="font-data-mono text-[10px] text-white/90 mr-6">XAU/USD: +0.45% (1,922.30)</span>
            <span className="font-data-mono text-[10px] text-white/90 mr-6">|</span>
            <span className="font-data-mono text-[10px] text-white/90 mr-6">EUR/USD: -0.12% (1.0842)</span>
            <span className="font-data-mono text-[10px] text-white/90 mr-6">|</span>
            <span className="font-data-mono text-[10px] text-white/90 mr-6">BTC: +2.1% ($42,800)</span>
          </div>
        </div>
      </div>
    </div>
  );
}

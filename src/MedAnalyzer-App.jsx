import { useState, useEffect, useRef, useCallback } from "react";
import {
  AreaChart, Area, BarChart, Bar, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, PieChart, Pie,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend
} from "recharts";
import {
  Shield, Lock, Eye, EyeOff, Mail, Upload, FileText, Activity, Heart, Brain,
  Droplets, Zap, AlertTriangle, CheckCircle, ChevronRight, ChevronDown, ChevronUp,
  ArrowLeft, User, LogOut, Home, BarChart3, Settings, Bell, Search, TrendingUp,
  TrendingDown, Sparkles, Loader2, FileUp, Watch, Moon, Footprints, Wind,
  Thermometer, Users, Stethoscope, ClipboardList, Gauge, Microscope, Pill,
  Calendar, Phone, LayoutDashboard, UserCircle, HeartPulse, Waves, Flame
} from "lucide-react";

// ════════════════════════════════════════════
// API CONFIGURATION
// ════════════════════════════════════════════
const API_BASE = "http://localhost:8000/api";

// Helper: call backend API with fallback to mock
const apiCall = async (endpoint, method = "GET", body = null) => {
  try {
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(`${API_BASE}${endpoint}`, opts);
    if (!res.ok) throw new Error(`API ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn(`API unavailable (${e.message}) — using local analysis`);
    return null;
  }
};

// ════════════════════════════════════════════
// THEME
// ════════════════════════════════════════════
const T = {
  bg: "#0a0e1a", bg2: "#111827", bg3: "#1a2035",
  card: "rgba(26,32,53,0.85)",
  glass: "rgba(255,255,255,0.04)", glass2: "rgba(255,255,255,0.08)",
  primary: "#7c3aed", primaryLight: "#a78bfa", primaryGlow: "rgba(124,58,237,0.35)",
  accent: "#06b6d4", accentGlow: "rgba(6,182,212,0.3)",
  success: "#10b981", warning: "#f59e0b", danger: "#ef4444",
  text: "#f1f5f9", textMuted: "#94a3b8", textDim: "#64748b",
  border: "rgba(255,255,255,0.08)",
  gradient1: "linear-gradient(135deg, #7c3aed 0%, #06b6d4 100%)",
  gradient2: "linear-gradient(135deg, #1a2035 0%, #0a0e1a 100%)",
  gradient3: "linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)",
  doctorAccent: "#3b82f6", doctorGlow: "rgba(59,130,246,0.3)",
};

// ════════════════════════════════════════════
// GLOBAL CSS
// ════════════════════════════════════════════
const globalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
  @keyframes pulse3d{0%,100%{transform:scale(1) rotateY(0deg);box-shadow:0 0 30px ${T.primaryGlow}}50%{transform:scale(1.02) rotateY(2deg);box-shadow:0 0 60px ${T.primaryGlow}}}
  @keyframes glow{0%,100%{opacity:0.5}50%{opacity:1}}
  @keyframes slideUp{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:translateY(0)}}
  @keyframes slideIn{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:translateX(0)}}
  @keyframes fadeIn{from{opacity:0}to{opacity:1}}
  @keyframes scaleIn{from{opacity:0;transform:scale(0.85)}to{opacity:1;transform:scale(1)}}
  @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
  @keyframes heartbeat{0%,100%{transform:scale(1)}14%{transform:scale(1.15)}28%{transform:scale(1)}42%{transform:scale(1.1)}70%{transform:scale(1)}}
  @keyframes orbFloat{0%{transform:translate(0,0) scale(1)}33%{transform:translate(30px,-20px) scale(1.1)}66%{transform:translate(-20px,15px) scale(0.95)}100%{transform:translate(0,0) scale(1)}}
  @keyframes borderGlow{0%,100%{border-color:rgba(124,58,237,0.3)}50%{border-color:rgba(124,58,237,0.7)}}
  @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  @keyframes successPop{0%{transform:scale(0) rotate(-45deg);opacity:0}50%{transform:scale(1.2) rotate(0deg);opacity:1}100%{transform:scale(1) rotate(0deg);opacity:1}}
  @keyframes ripple{0%{transform:scale(0);opacity:0.5}100%{transform:scale(4);opacity:0}}
  @keyframes breathe{0%,100%{box-shadow:0 0 20px rgba(124,58,237,0.2)}50%{box-shadow:0 0 40px rgba(124,58,237,0.5)}}
  *{margin:0;padding:0;box-sizing:border-box;}
  ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:${T.primary};border-radius:4px}
  ::selection{background:${T.primary};color:white}
  input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
`;

// ════════════════════════════════════════════
// SHARED COMPONENTS
// ════════════════════════════════════════════
const Orb = ({ size = 200, color = T.primary, top, left, right, bottom, delay = 0 }) => (
  <div style={{
    position:"absolute",top,left,right,bottom,width:size,height:size,borderRadius:"50%",
    background:`radial-gradient(circle,${color}40 0%,transparent 70%)`,
    filter:"blur(60px)",animation:`orbFloat 8s ease-in-out ${delay}s infinite`,pointerEvents:"none",zIndex:0
  }}/>
);

const GlassCard = ({ children, style = {}, hover3d = false, onClick }) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const ref = useRef(null);
  const handleMove = useCallback((e) => {
    if (!hover3d || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setTilt({ x: ((e.clientX - r.left) / r.width - 0.5) * 12, y: ((e.clientY - r.top) / r.height - 0.5) * -12 });
  }, [hover3d]);
  return (
    <div ref={ref} onClick={onClick} onMouseMove={handleMove} onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      style={{
        background:T.card, backdropFilter:"blur(20px)", WebkitBackdropFilter:"blur(20px)",
        border:`1px solid ${T.border}`, borderRadius:20, padding:24, position:"relative", overflow:"hidden",
        transform:`perspective(1000px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
        transition:"transform 0.15s ease-out, box-shadow 0.3s ease",
        boxShadow: hover3d && (tilt.x||tilt.y) ? `0 20px 60px rgba(0,0,0,0.4),0 0 30px ${T.primaryGlow}` : "0 8px 32px rgba(0,0,0,0.3)",
        cursor: onClick ? "pointer" : "default", ...style
      }}>{children}</div>
  );
};

const Btn = ({ children, onClick, loading, style = {}, variant = "primary", disabled, small }) => (
  <button onClick={onClick} disabled={disabled || loading} style={{
    width: small ? "auto" : "100%", padding: small ? "10px 20px" : "16px 24px",
    background: variant === "primary" ? T.gradient1 : variant === "danger" ? T.danger : "transparent",
    border: variant === "outline" ? `1px solid ${T.border}` : "none",
    borderRadius:14, color:T.text, fontSize: small ? 13 : 16, fontWeight:700,
    cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1,
    fontFamily:"inherit", transition:"all 0.3s ease", letterSpacing:0.5,
    boxShadow: variant === "primary" ? `0 8px 30px ${T.primaryGlow}` : "none",
    display:"flex", alignItems:"center", justifyContent:"center", gap:10, ...style
  }}>
    {loading && <Loader2 size={16} style={{animation:"spin 1s linear infinite"}}/>}
    {children}
  </button>
);

const Input = ({ icon: Icon, type = "text", placeholder, value, onChange, error, rightIcon, onRightClick, style = {} }) => (
  <div style={{ position:"relative", marginBottom: error ? 4 : 16, ...style }}>
    <div style={{
      display:"flex", alignItems:"center", gap:12,
      background:T.glass, border:`1.5px solid ${error ? T.danger : T.border}`,
      borderRadius:14, padding:"14px 16px", transition:"all 0.3s ease",
    }}>
      {Icon && <Icon size={20} color={T.textDim}/>}
      <input type={type} placeholder={placeholder} value={value} onChange={onChange}
        style={{ flex:1, background:"none", border:"none", outline:"none", color:T.text, fontSize:15, fontFamily:"inherit", width:"100%" }}/>
      {rightIcon && <div onClick={onRightClick} style={{cursor:"pointer",display:"flex"}}>{rightIcon}</div>}
    </div>
    {error && <p style={{color:T.danger,fontSize:12,marginTop:4,marginLeft:4}}>{error}</p>}
  </div>
);

const AnimNum = ({ value, duration = 1500 }) => {
  const [d, setD] = useState(0);
  useEffect(() => {
    let s = 0; const step = value / (duration / 16);
    const t = setInterval(() => { s += step; if (s >= value) { setD(value); clearInterval(t); } else setD(Math.round(s)); }, 16);
    return () => clearInterval(t);
  }, [value, duration]);
  return <span>{d}</span>;
};

const Badge = ({ status, large }) => {
  const c = { good:T.success, moderate:T.warning, risk:T.danger, normal:T.accent, critical:T.danger, low:T.success, high:T.danger, medium:T.warning }[status] || T.textMuted;
  return (
    <span style={{
      display:"inline-flex",alignItems:"center",gap:6,
      background:`${c}20`,color:c,padding: large ? "6px 16px" : "4px 12px",
      borderRadius:20,fontSize: large ? 13 : 12,fontWeight:600,textTransform:"capitalize"
    }}>
      <span style={{width:6,height:6,borderRadius:"50%",background:c}}/>{status}
    </span>
  );
};

const ScoreRing = ({ score, size = 140, strokeWidth = 10, color }) => {
  const c = color || (score >= 85 ? T.success : score >= 70 ? T.warning : T.danger);
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <div style={{ position:"relative", width:size, height:size }}>
      <svg viewBox={`0 0 ${size} ${size}`} style={{transform:"rotate(-90deg)"}}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={T.glass2} strokeWidth={strokeWidth}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={c} strokeWidth={strokeWidth}
          strokeLinecap="round" strokeDasharray={`${(score/100)*circ} ${circ}`}
          style={{transition:"stroke-dasharray 1.5s ease"}}/>
      </svg>
      <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
        <span style={{fontSize:size*0.26,fontWeight:800,color:T.text}}><AnimNum value={score}/></span>
        <span style={{fontSize:size*0.085,color:T.textMuted}}>/ 100</span>
      </div>
    </div>
  );
};

const SectionHeader = ({ icon: Ic, title, subtitle, color = T.primaryLight, right }) => (
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      {Ic && <Ic size={18} color={color}/>}
      <div>
        <h3 style={{color:T.text,fontSize:16,fontWeight:700}}>{title}</h3>
        {subtitle && <p style={{color:T.textDim,fontSize:12,marginTop:2}}>{subtitle}</p>}
      </div>
    </div>
    {right}
  </div>
);

// ════════════════════════════════════════════
// MOCK DATASETS (based on the research paper)
// PIMA Diabetes + Cleveland Heart + Wearable
// ════════════════════════════════════════════

const WEARABLE_DATA = {
  heartRate: { current: 72, min: 58, max: 142, avg: 74, unit: "bpm" },
  hrv: { current: 42, unit: "ms", status: "moderate" },
  spo2: { current: 97, min: 94, max: 99, unit: "%", status: "good" },
  steps: { current: 6842, goal: 10000 },
  calories: { current: 1847, goal: 2200 },
  sleep: { total: 6.5, deep: 1.8, light: 3.2, rem: 1.5, unit: "hrs", score: 68 },
  stress: { current: 45, unit: "/100", status: "moderate" },
  skinTemp: { current: 33.2, unit: "\u00b0C" },
  respRate: { current: 16, unit: "br/min" },
  daily: [
    { day:"Mon", hr:71, steps:7200, sleep:7.1, spo2:97, stress:38 },
    { day:"Tue", hr:74, steps:5400, sleep:6.2, spo2:96, stress:52 },
    { day:"Wed", hr:69, steps:8900, sleep:7.5, spo2:98, stress:30 },
    { day:"Thu", hr:76, steps:4200, sleep:5.8, spo2:97, stress:61 },
    { day:"Fri", hr:73, steps:6800, sleep:6.5, spo2:97, stress:45 },
    { day:"Sat", hr:68, steps:11200, sleep:8.0, spo2:98, stress:25 },
    { day:"Sun", hr:70, steps:9500, sleep:7.8, spo2:98, stress:28 },
  ]
};

// Expanded biomarkers matching GitHub LAB_FEATURES + sample_report.txt
const BIOCHEMICAL_DATA = [
  // CBC
  { name:"Hemoglobin", value:14.2, unit:"g/dL", range:"13.5-17.5", status:"normal" },
  { name:"WBC", value:7800, unit:"/\u03bcL", range:"4500-11000", status:"normal" },
  { name:"Platelets", value:245, unit:"K/\u03bcL", range:"150-400", status:"normal" },
  { name:"RBC", value:4.9, unit:"M/\u03bcL", range:"4.5-5.5", status:"normal" },
  { name:"Hematocrit", value:42.5, unit:"%", range:"39-50", status:"normal" },
  { name:"MCV", value:86.7, unit:"fL", range:"80-100", status:"normal" },
  { name:"MCH", value:29.0, unit:"pg", range:"27-33", status:"normal" },
  { name:"RDW", value:13.2, unit:"%", range:"11.5-14.5", status:"normal" },
  // Metabolic Panel
  { name:"Fasting Glucose", value:112, unit:"mg/dL", range:"70-100", status:"moderate" },
  { name:"HbA1c", value:5.9, unit:"%", range:"< 5.7", status:"moderate" },
  { name:"Insulin", value:18, unit:"\u03bcIU/mL", range:"2.6-24.9", status:"normal" },
  // Lipid Panel
  { name:"Total Cholesterol", value:210, unit:"mg/dL", range:"< 200", status:"moderate" },
  { name:"HDL", value:52, unit:"mg/dL", range:"> 40", status:"normal" },
  { name:"LDL", value:128, unit:"mg/dL", range:"< 100", status:"moderate" },
  { name:"Triglycerides", value:155, unit:"mg/dL", range:"< 150", status:"moderate" },
  // Liver
  { name:"ALT (SGPT)", value:32, unit:"U/L", range:"7-56", status:"normal" },
  { name:"AST (SGOT)", value:28, unit:"U/L", range:"10-40", status:"normal" },
  { name:"Total Bilirubin", value:0.8, unit:"mg/dL", range:"0.1-1.2", status:"normal" },
  { name:"Albumin", value:4.1, unit:"g/dL", range:"3.5-5.5", status:"normal" },
  // Kidney
  { name:"Creatinine", value:1.0, unit:"mg/dL", range:"0.7-1.3", status:"normal" },
  { name:"Blood Urea", value:18, unit:"mg/dL", range:"7-20", status:"normal" },
  { name:"Sodium", value:140, unit:"mEq/L", range:"136-145", status:"normal" },
  { name:"Potassium", value:4.5, unit:"mEq/L", range:"3.5-5.0", status:"normal" },
  // Thyroid
  { name:"TSH", value:2.5, unit:"mIU/L", range:"0.4-4.0", status:"normal" },
  { name:"T3", value:1.8, unit:"ng/dL", range:"0.8-2.0", status:"normal" },
  { name:"T4", value:8.0, unit:"\u03bcg/dL", range:"4.5-12.0", status:"normal" },
  // Vitamins & Minerals
  { name:"Vitamin D", value:22, unit:"ng/mL", range:"30-100", status:"risk" },
  { name:"Vitamin B12", value:380, unit:"pg/mL", range:"200-900", status:"normal" },
  { name:"Iron", value:85, unit:"\u03bcg/dL", range:"60-170", status:"normal" },
  // Vitals
  { name:"Blood Pressure", value:"128/82", unit:"mmHg", range:"< 120/80", status:"moderate" },
  { name:"BMI", value:27.5, unit:"kg/m\u00b2", range:"18.5-24.9", status:"moderate" },
];

// 9 diseases matching diseases_engine.py from GitHub repo
// Risk scores calculated using sample_report.txt values + sample_wearable.csv through rule-weighted scoring
const DISEASE_RISKS = [
  { disease:"Type 2 Diabetes", risk:62, severity:"high", model:"Rule-Weighted + XGBoost",
    confidence:91, trend:"increasing", icon:"\ud83e\ude78",
    factors:["HbA1c 5.9% in pre-diabetic range (+22)","Fasting glucose 112 mg/dL \u2014 pre-diabetic (+15)","Moderate daily steps (6842 avg)","Sleep deficit 6.5 hrs \u2014 insulin resistance link (+7)","High stress index on Apr 13 (61) \u2014 cortisol-driven glucose rise (+8)"],
    shapValues:[
      { feature:"HbA1c",impact:0.32,direction:"risk" },
      { feature:"Fasting Glucose",impact:0.22,direction:"risk" },
      { feature:"Stress Index",impact:0.12,direction:"risk" },
      { feature:"Sleep Hours",impact:0.10,direction:"risk" },
      { feature:"Daily Steps",impact:-0.08,direction:"protective" },
    ]
  },
  { disease:"Hypertension", risk:35, severity:"medium", model:"Rule-Weighted + RF",
    confidence:88, trend:"stable", icon:"\ud83e\ude7a",
    factors:["Systolic BP 128 mmHg \u2014 elevated but below Stage 1 threshold","LDL 128 mg/dL \u2014 vascular load","Triglycerides 155 mg/dL \u2014 borderline","Stress episodes (max 61) \u2014 sympathetic activation","Sleep <7 hrs on some days \u2014 nocturnal BP dysregulation"],
    shapValues:[
      { feature:"Blood Pressure",impact:0.18,direction:"risk" },
      { feature:"LDL",impact:0.12,direction:"risk" },
      { feature:"Triglycerides",impact:0.10,direction:"risk" },
      { feature:"Stress Index",impact:0.08,direction:"risk" },
      { feature:"Heart Rate",impact:-0.05,direction:"protective" },
    ]
  },
  { disease:"Coronary Artery Disease", risk:31, severity:"medium", model:"Rule-Weighted + XGBoost",
    confidence:86, trend:"stable", icon:"\u2764\ufe0f",
    factors:["LDL 128 mg/dL \u2014 borderline high (+8)","Total Cholesterol 210 mg/dL \u2014 elevated","Triglycerides 155 mg/dL \u2014 elevated CV risk","HRV 42ms avg \u2014 moderate autonomic function","Pre-diabetic HbA1c 5.9% \u2014 vascular risk multiplier"],
    shapValues:[
      { feature:"LDL Cholesterol",impact:0.20,direction:"risk" },
      { feature:"Triglycerides",impact:0.15,direction:"risk" },
      { feature:"HbA1c",impact:0.10,direction:"risk" },
      { feature:"HRV",impact:0.08,direction:"risk" },
      { feature:"Exercise (Steps)",impact:-0.12,direction:"protective" },
    ]
  },
  { disease:"Metabolic Syndrome", risk:55, severity:"medium", model:"Rule-Weighted NCEP Criteria",
    confidence:90, trend:"increasing", icon:"\u2699\ufe0f",
    factors:["\u26a0\ufe0f 3/5 Metabolic Syndrome criteria met","Elevated fasting glucose 112 mg/dL (MetS criterion)","Triglycerides 155 mg/dL \u2265 150 (MetS criterion)","Systolic BP 128 mmHg \u2014 near threshold","Low-moderate activity \u2014 obesity proxy"],
    shapValues:[
      { feature:"Fasting Glucose",impact:0.28,direction:"risk" },
      { feature:"Triglycerides",impact:0.25,direction:"risk" },
      { feature:"Blood Pressure",impact:0.15,direction:"risk" },
      { feature:"HDL (52 mg/dL)",impact:-0.05,direction:"protective" },
      { feature:"Daily Steps",impact:0.10,direction:"risk" },
    ]
  },
  { disease:"Anaemia", risk:8, severity:"low", model:"Rule-Weighted + RF",
    confidence:95, trend:"stable", icon:"\ud83d\udd34",
    factors:["Hemoglobin 14.2 g/dL \u2014 well within normal range","RBC count normal","No microcytic or macrocytic indicators","SpO2 97-98% \u2014 adequate oxygen delivery"],
    shapValues:[
      { feature:"Hemoglobin",impact:-0.30,direction:"protective" },
      { feature:"SpO2",impact:-0.15,direction:"protective" },
      { feature:"Iron (85 \u03bcg/dL)",impact:-0.10,direction:"protective" },
    ]
  },
  { disease:"Chronic Kidney Disease", risk:10, severity:"low", model:"Rule-Weighted + RF",
    confidence:96, trend:"stable", icon:"\ud83e\udede",
    factors:["Creatinine 1.0 mg/dL \u2014 normal range","Blood Urea 18 mg/dL \u2014 normal","No hypertensive nephropathy signal","Adequate hydration indicated"],
    shapValues:[
      { feature:"Creatinine",impact:0.03,direction:"neutral" },
      { feature:"Blood Urea",impact:0.02,direction:"neutral" },
      { feature:"Blood Pressure",impact:0.05,direction:"neutral" },
      { feature:"HbA1c",impact:-0.04,direction:"protective" },
    ]
  },
  { disease:"Liver Disease (NAFLD)", risk:15, severity:"low", model:"Rule-Weighted + LSTM",
    confidence:94, trend:"stable", icon:"\ud83d\udfe4",
    factors:["ALT/SGPT 32 U/L \u2014 within normal","AST/SGOT 28 U/L \u2014 normal","AST:ALT ratio 0.88 \u2014 no alcoholic pattern","Moderate activity \u2014 no NAFLD progression risk"],
    shapValues:[
      { feature:"ALT (SGPT)",impact:0.05,direction:"neutral" },
      { feature:"AST (SGOT)",impact:0.04,direction:"neutral" },
      { feature:"Triglycerides",impact:0.08,direction:"risk" },
      { feature:"Exercise",impact:-0.12,direction:"protective" },
    ]
  },
  { disease:"Thyroid Disorder", risk:12, severity:"low", model:"Rule-Weighted + XGBoost",
    confidence:93, trend:"stable", icon:"\ud83e\udd8b",
    factors:["TSH 2.5 mIU/L \u2014 euthyroid (normal)","Heart rate 68-76 bpm \u2014 no tachy/bradycardia","Normal activity pattern \u2014 no fatigue signal","Sleep 6.5 hrs \u2014 within acceptable range"],
    shapValues:[
      { feature:"TSH",impact:0.04,direction:"neutral" },
      { feature:"Heart Rate",impact:-0.03,direction:"protective" },
      { feature:"Sleep Hours",impact:0.05,direction:"neutral" },
    ]
  },
  { disease:"Sleep Apnea / Sleep Disorder", risk:22, severity:"low", model:"Rule-Weighted + LSTM",
    confidence:87, trend:"stable", icon:"\ud83d\ude34",
    factors:["SpO2 96-98% \u2014 adequate oxygenation","HRV variable (38-50 ms) \u2014 some autonomic stress","Sleep range 5.8-8.0 hrs \u2014 inconsistent","Stress spikes to 61 on some days \u2014 sympathetic arousal"],
    shapValues:[
      { feature:"SpO2",impact:-0.10,direction:"protective" },
      { feature:"HRV",impact:0.12,direction:"risk" },
      { feature:"Sleep Quality",impact:0.08,direction:"risk" },
      { feature:"Stress Index",impact:0.10,direction:"risk" },
    ]
  },
];

const TREND_DATA_6M = [
  { month:"Nov", glucose:98, cholesterol:195, hba1c:5.5, hr:70, steps:8200, sleep:7.2 },
  { month:"Dec", glucose:102, cholesterol:198, hba1c:5.6, hr:71, steps:7800, sleep:7.0 },
  { month:"Jan", glucose:105, cholesterol:202, hba1c:5.7, hr:72, steps:7100, sleep:6.8 },
  { month:"Feb", glucose:108, cholesterol:205, hba1c:5.7, hr:73, steps:6500, sleep:6.5 },
  { month:"Mar", glucose:110, cholesterol:208, hba1c:5.8, hr:73, steps:6200, sleep:6.3 },
  { month:"Apr", glucose:112, cholesterol:210, hba1c:5.9, hr:72, steps:6842, sleep:6.5 },
];

// Organ health mapped from 9-disease risk scores (100 - risk_pct)
const ORGAN_HEALTH = [
  { name:"Pancreas", score:38, status:"moderate" },   // Diabetes risk 62%
  { name:"Heart", score:69, status:"moderate" },       // CAD 31% + Hypertension 35% avg
  { name:"Metabolism", score:45, status:"moderate" },   // Metabolic Syndrome 55%
  { name:"Blood", score:92, status:"good" },           // Anaemia 8%
  { name:"Kidneys", score:90, status:"good" },         // CKD 10%
  { name:"Liver", score:85, status:"good" },           // Liver Disease 15%
  { name:"Thyroid", score:88, status:"good" },         // Thyroid 12%
  { name:"Sleep", score:78, status:"moderate" },       // Sleep Apnea 22%
];

const RADAR_DATA = ORGAN_HEALTH.map(o => ({ metric: o.name, score: o.score }));

const PATIENTS = [
  { id:1, name:"Shanmuganathan P.", age:32, gender:"M", lastVisit:"Apr 16, 2026", overallScore:72, riskLevel:"moderate", conditions:["Pre-Diabetes","Metabolic Syndrome","Dyslipidemia","Vit D Deficiency"], avatar:"SP" },
  { id:2, name:"Priya Krishnan", age:28, gender:"F", lastVisit:"Apr 14, 2026", overallScore:91, riskLevel:"good", conditions:["Vitamin D Deficiency"], avatar:"PK" },
  { id:3, name:"Rajesh Venkatesh", age:55, gender:"M", lastVisit:"Apr 12, 2026", overallScore:62, riskLevel:"risk", conditions:["Type 2 Diabetes","Hypertension","CVD Risk"], avatar:"RV" },
  { id:4, name:"Lakshmi Narayanan", age:45, gender:"F", lastVisit:"Apr 10, 2026", overallScore:85, riskLevel:"good", conditions:["Hypothyroidism"], avatar:"LN" },
  { id:5, name:"Karthik Sundaram", age:38, gender:"M", lastVisit:"Apr 8, 2026", overallScore:72, riskLevel:"moderate", conditions:["Fatty Liver","Obesity"], avatar:"KS" },
];

// Recommendations aligned with diseases_engine.py advice strings
const RECOMMENDATIONS = [
  { priority:"high", text:"Monitor HbA1c and fasting glucose every 3 months. Follow a low-glycaemic diet, aim for 7,000+ steps/day, and consult an endocrinologist if HbA1c reaches 6.5%", category:"Diabetes" },
  { priority:"high", text:"3/5 Metabolic Syndrome criteria met \u2014 focus on weight loss, 150+ min/week aerobic exercise, and reduced refined carb intake. Request full lipid panel + fasting insulin", category:"Metabolic" },
  { priority:"high", text:"Begin Vitamin D3 supplementation (2000 IU/day) \u2014 current 22 ng/mL severely below 30-100 range. Retest in 90 days", category:"Supplement" },
  { priority:"medium", text:"Adopt heart-healthy Mediterranean diet. Request lipid panel + ECG from cardiologist. LDL 128 and Triglycerides 155 both elevated", category:"Cardiovascular" },
  { priority:"medium", text:"Track BP twice daily. Limit sodium to <2g/day, reduce alcohol. Current 128/82 is elevated \u2014 if consistently \u2265140/90, seek physician review", category:"Hypertension" },
  { priority:"medium", text:"Improve sleep consistency \u2014 range of 5.8-8.0 hrs shows irregular pattern. Avoid alcohol before sleep, maintain regular schedule", category:"Sleep" },
  { priority:"low", text:"Request free T3, free T4, and anti-TPO antibodies at next checkup. Current thyroid function normal but worth monitoring", category:"Thyroid" },
  { priority:"low", text:"Schedule comprehensive follow-up: lipid panel, HbA1c, fasting insulin, Vitamin D retest, and liver function in 90 days", category:"Follow-up" },
];

// ════════════════════════════════════════════
// USER STORE (in-memory authentication)
// ════════════════════════════════════════════
const userStore = {
  _accounts: [],

  register(email, password, role, fullName, phone) {
    const existing = this._accounts.find(a => a.email.toLowerCase() === email.toLowerCase() && a.role === role);
    if (existing) return { success: false, error: "An account with this email already exists" };
    this._accounts.push({ email: email.toLowerCase(), password, role, fullName, phone, createdAt: Date.now() });
    return { success: true };
  },

  authenticate(email, password, role) {
    const account = this._accounts.find(a => a.email.toLowerCase() === email.toLowerCase() && a.role === role);
    if (!account) return { success: false, error: "No account found with this email. Please create an account first." };
    if (account.password !== password) return { success: false, error: "Incorrect password. Please try again." };
    return { success: true, user: { email: account.email, fullName: account.fullName, role: account.role } };
  },

  emailExists(email, role) {
    return this._accounts.some(a => a.email.toLowerCase() === email.toLowerCase() && a.role === role);
  }
};

// ════════════════════════════════════════════
// LOGIN SCREEN
// ════════════════════════════════════════════
const LoginScreen = ({ onLogin }) => {
  const [role, setRole] = useState(null);
  const [mode, setMode] = useState("login"); // "login" | "signup" | "forgot"
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [mounted, setMounted] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  useEffect(() => { setTimeout(() => setMounted(true), 100); }, []);

  const resetForm = () => { setFullName(""); setPhone(""); setEmail(""); setPass(""); setConfirmPass(""); setErrors({}); setShowPass(false); setShowConfirmPass(false); setResetSent(false); setAgreeTerms(false); };

  const validateEmail = (val) => {
    if (!val || !val.trim()) return "Email is required";
    const trimmed = val.trim();
    if (trimmed.length < 5) return "Email is too short";
    if (!trimmed.includes("@")) return "Email must contain @";
    const parts = trimmed.split("@");
    if (parts.length !== 2) return "Email must have exactly one @";
    if (!parts[0] || parts[0].length < 1) return "Missing username before @";
    if (!parts[1] || !parts[1].includes(".")) return "Invalid domain (missing dot)";
    const domainParts = parts[1].split(".");
    if (domainParts.some(p => p.length === 0)) return "Invalid domain format";
    if (domainParts[domainParts.length - 1].length < 2) return "Invalid domain extension";
    if (/[^a-zA-Z0-9.@_+-]/.test(trimmed)) return "Email contains invalid characters";
    return null;
  };

  const validate = () => {
    const e = {};
    if (mode === "signup") {
      if (!fullName.trim()) e.fullName = "Full name is required";
      else if (fullName.trim().length < 2) e.fullName = "Name must be at least 2 characters";
      if (!phone.trim()) e.phone = "Phone number is required";
      else if (!/^\+?[\d\s-]{8,15}$/.test(phone.trim())) e.phone = "Enter a valid phone number";
    }
    const emailErr = validateEmail(email);
    if (emailErr) e.email = emailErr;
    if (mode !== "forgot") {
      if (!pass) e.pass = "Password is required";
      else if (pass.length < 6) e.pass = "Min 6 characters required";
      else if (mode === "signup" && !/(?=.*[A-Z])(?=.*\d)/.test(pass)) e.pass = "Must include uppercase & number";
    }
    if (mode === "signup") {
      if (!confirmPass) e.confirmPass = "Please confirm your password";
      else if (pass !== confirmPass) e.confirmPass = "Passwords do not match";
      if (!agreeTerms) e.terms = "Please agree to the Terms of Service";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    setLoading(true);
    if (mode === "forgot") {
      // Check if account exists before sending reset link
      setTimeout(() => {
        if (!userStore.emailExists(email.trim(), role)) {
          setLoading(false);
          setErrors({ email: "No account found with this email" });
          return;
        }
        setLoading(false); setResetSent(true);
      }, 1800);
    } else if (mode === "signup") {
      // Register the new account
      setTimeout(() => {
        const result = userStore.register(email.trim(), pass, role, fullName.trim(), phone.trim());
        setLoading(false);
        if (!result.success) {
          setErrors({ email: result.error });
          return;
        }
        setSignupSuccess(true);
        setTimeout(() => { setSignupSuccess(false); setMode("login"); resetForm(); }, 2500);
      }, 2000);
    } else {
      // Login — authenticate against stored credentials
      setTimeout(() => {
        const result = userStore.authenticate(email.trim(), pass, role);
        setLoading(false);
        if (!result.success) {
          setErrors({ pass: result.error });
          return;
        }
        onLogin(role, result.user);
      }, 2000);
    }
  };

  const switchMode = (newMode) => { setMode(newMode); resetForm(); };

  const accentColor = role === "doctor" ? T.doctorAccent : T.primary;
  const accentGlow = role === "doctor" ? T.doctorGlow : T.primaryGlow;

  return (
    <div style={{
      minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center",
      background:T.bg, position:"relative", overflow:"hidden", padding:20,
      fontFamily:"'Inter',system-ui,sans-serif"
    }}>
      <Orb size={300} color={role === "doctor" ? T.doctorAccent : T.primary} top="-10%" left="-10%"/>
      <Orb size={250} color={T.accent} bottom="-5%" right="-10%" delay={2}/>
      <Orb size={180} color="#ec4899" top="50%" left="60%" delay={4}/>

      <div style={{
        width:"100%", maxWidth:440, zIndex:1,
        opacity: mounted ? 1 : 0, transform: mounted ? "translateY(0)" : "translateY(30px)",
        transition:"all 0.8s cubic-bezier(0.16,1,0.3,1)"
      }}>
        {/* Logo */}
        <div style={{textAlign:"center",marginBottom:36}}>
          <div style={{
            width:80,height:80,borderRadius:24,margin:"0 auto 20px",
            background: role === "doctor" ? "linear-gradient(135deg,#3b82f6,#06b6d4)" : T.gradient1,
            display:"flex",alignItems:"center",justifyContent:"center",
            boxShadow:`0 12px 40px ${accentGlow}`, animation:"pulse3d 3s ease-in-out infinite",
            transition:"all 0.5s ease"
          }}>
            {role === "doctor" ? <Stethoscope size={36} color="white"/> : <Activity size={36} color="white"/>}
          </div>
          <h1 style={{color:T.text,fontSize:28,fontWeight:800,letterSpacing:-0.5}}>
            Proactive<span style={{background:T.gradient1,WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>Health</span>
          </h1>
          <p style={{color:T.textDim,fontSize:13,marginTop:6}}>AI-Powered Disease Risk Prediction System</p>
        </div>

        {/* Role Selection */}
        {!role && (
          <div style={{animation:"slideUp 0.5s ease"}}>
            <p style={{color:T.textMuted,fontSize:14,textAlign:"center",marginBottom:20}}>Select your role to continue</p>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:20}}>
              {[
                { id:"user", icon:User, label:"User", desc:"View your health data, reports & AI predictions", color:T.primary, glow:T.primaryGlow },
                { id:"doctor", icon:Stethoscope, label:"Doctor", desc:"Manage patients, review reports & prescribe", color:T.doctorAccent, glow:T.doctorGlow },
              ].map(({ id, icon:Ic, label, desc, color, glow }) => (
                <GlassCard key={id} hover3d onClick={() => setRole(id)} style={{
                  padding:24, textAlign:"center", cursor:"pointer",
                  border:`1.5px solid ${T.border}`, transition:"all 0.3s ease",
                }}>
                  <div style={{
                    width:56,height:56,borderRadius:16,margin:"0 auto 14px",
                    background:`${color}15`, display:"flex",alignItems:"center",justifyContent:"center",
                    boxShadow:`0 4px 20px ${glow}`
                  }}>
                    <Ic size={26} color={color}/>
                  </div>
                  <h3 style={{color:T.text,fontSize:16,fontWeight:700}}>{label}</h3>
                  <p style={{color:T.textDim,fontSize:12,marginTop:6,lineHeight:1.5}}>{desc}</p>
                </GlassCard>
              ))}
            </div>
          </div>
        )}

        {/* Signup Success Overlay */}
        {signupSuccess && (
          <div style={{position:"fixed",inset:0,zIndex:200,background:"rgba(10,14,26,0.9)",display:"flex",alignItems:"center",justifyContent:"center",animation:"fadeIn 0.3s ease"}}>
            <div style={{textAlign:"center",animation:"scaleIn 0.5s ease"}}>
              <div style={{width:80,height:80,borderRadius:"50%",margin:"0 auto 20px",background:`${T.success}15`,display:"flex",alignItems:"center",justifyContent:"center",animation:"successPop 0.6s ease"}}>
                <CheckCircle size={40} color={T.success}/>
              </div>
              <h2 style={{color:T.text,fontSize:22,fontWeight:800,marginBottom:8}}>Account Created!</h2>
              <p style={{color:T.textMuted,fontSize:14}}>Redirecting to login...</p>
            </div>
          </div>
        )}

        {/* Login / Signup Form */}
        {role && (
          <GlassCard style={{padding:32,animation:"scaleIn 0.4s ease"}} hover3d>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:20}}>
              <Shield size={16} color={T.success}/>
              <span style={{color:T.success,fontSize:11,fontWeight:600}}>256-bit AES Encrypted \u2022 HIPAA Compliant</span>
            </div>

            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:24}}>
              <div onClick={() => { if (mode === "forgot") { switchMode("login"); } else if (mode === "signup") { switchMode("login"); } else { setRole(null); setMode("login"); resetForm(); } }} style={{cursor:"pointer",display:"flex"}}>
                <ArrowLeft size={18} color={T.textMuted}/>
              </div>
              <div>
                <h2 style={{color:T.text,fontSize:20,fontWeight:700}}>
                  {mode === "forgot"
                    ? "Reset Password"
                    : mode === "signup"
                      ? `Create ${role === "doctor" ? "Doctor" : "User"} Account`
                      : role === "doctor" ? "Doctor Login" : "User Login"}
                </h2>
                <p style={{color:T.textDim,fontSize:13,marginTop:2}}>
                  {mode === "forgot"
                    ? "We'll send a reset link to your email"
                    : mode === "signup"
                      ? "Fill in your details to get started"
                      : role === "doctor" ? "Access your patient management dashboard" : "Access your health dashboard"}
                </p>
              </div>
            </div>

            {/* Forgot Password - Reset Sent Success */}
            {mode === "forgot" && resetSent && (
              <div style={{textAlign:"center",padding:20,animation:"scaleIn 0.4s ease"}}>
                <div style={{width:64,height:64,borderRadius:"50%",margin:"0 auto 16px",background:`${T.success}15`,display:"flex",alignItems:"center",justifyContent:"center",animation:"successPop 0.5s ease"}}>
                  <Mail size={28} color={T.success}/>
                </div>
                <h3 style={{color:T.text,fontSize:16,fontWeight:700,marginBottom:8}}>Reset Link Sent!</h3>
                <p style={{color:T.textMuted,fontSize:13,lineHeight:1.6,marginBottom:6}}>
                  We've sent a password reset link to
                </p>
                <p style={{color:accentColor,fontSize:14,fontWeight:600,marginBottom:16}}>{email}</p>
                <p style={{color:T.textDim,fontSize:12,lineHeight:1.6,marginBottom:20}}>
                  Check your inbox and spam folder. The link expires in 15 minutes.
                </p>
                <Btn onClick={() => switchMode("login")}
                  style={{background: role === "doctor" ? "linear-gradient(135deg,#3b82f6,#06b6d4)" : T.gradient1, boxShadow:`0 8px 30px ${accentGlow}`}}>
                  Back to Sign In
                </Btn>
                <p style={{color:T.textDim,fontSize:12,marginTop:16}}>
                  Didn't receive it? <span onClick={() => { setResetSent(false); }} style={{color:accentColor,cursor:"pointer",fontWeight:600}}>Resend link</span>
                </p>
              </div>
            )}

            {/* Forgot Password - Email Input */}
            {mode === "forgot" && !resetSent && (
              <>
                <div style={{width:56,height:56,borderRadius:16,margin:"0 auto 20px",background:`${accentColor}15`,display:"flex",alignItems:"center",justifyContent:"center"}}>
                  <Lock size={24} color={accentColor}/>
                </div>
                <Input icon={Mail} type="email" placeholder="Enter your registered email" value={email}
                  onChange={e => { setEmail(e.target.value); setErrors(p => ({...p,email:""})); }} error={errors.email}/>
                <Btn onClick={handleSubmit} loading={loading}
                  style={{background: role === "doctor" ? "linear-gradient(135deg,#3b82f6,#06b6d4)" : T.gradient1, boxShadow:`0 8px 30px ${accentGlow}`}}>
                  {loading ? "Sending Reset Link..." : "Send Reset Link"}
                </Btn>
                <div style={{textAlign:"center",marginTop:20}}>
                  <span style={{color:T.textDim,fontSize:13}}>Remember your password? </span>
                  <span onClick={() => switchMode("login")} style={{color:accentColor,fontSize:13,fontWeight:600,cursor:"pointer"}}>Sign In</span>
                </div>
              </>
            )}

            {/* Signup fields */}
            {mode === "signup" && (
              <>
                <Input icon={User} placeholder="Full Name" value={fullName}
                  onChange={e => { setFullName(e.target.value); setErrors(p => ({...p,fullName:""})); }} error={errors.fullName}/>
                <Input icon={Phone} type="tel" placeholder="Phone Number" value={phone}
                  onChange={e => { setPhone(e.target.value); setErrors(p => ({...p,phone:""})); }} error={errors.phone}/>
              </>
            )}

            {/* Email - shown for login and signup (forgot has its own above) */}
            {mode !== "forgot" && (
              <Input icon={Mail} type="email" placeholder="Enter your email" value={email}
                onChange={e => { setEmail(e.target.value); setErrors(p => ({...p,email:""})); }} error={errors.email}/>
            )}

            {/* Password - shown for login and signup */}
            {mode !== "forgot" && (
              <Input icon={Lock} type={showPass ? "text" : "password"} placeholder={mode === "signup" ? "Create a password" : "Enter your password"}
                value={pass} onChange={e => { setPass(e.target.value); setErrors(p => ({...p,pass:""})); }}
                error={errors.pass}
                rightIcon={showPass ? <EyeOff size={18} color={T.textDim}/> : <Eye size={18} color={T.textDim}/>}
                onRightClick={() => setShowPass(!showPass)}/>
            )}

            {mode === "signup" && (
              <>
                <Input icon={Lock} type={showConfirmPass ? "text" : "password"} placeholder="Confirm password"
                  value={confirmPass} onChange={e => { setConfirmPass(e.target.value); setErrors(p => ({...p,confirmPass:""})); }}
                  error={errors.confirmPass}
                  rightIcon={showConfirmPass ? <EyeOff size={18} color={T.textDim}/> : <Eye size={18} color={T.textDim}/>}
                  onRightClick={() => setShowConfirmPass(!showConfirmPass)}/>

                {/* Password strength indicator */}
                {pass.length > 0 && (
                  <div style={{marginBottom:16}}>
                    <div style={{display:"flex",gap:4,marginBottom:6}}>
                      {[1,2,3,4].map(i => {
                        const strength = (pass.length >= 6 ? 1 : 0) + (/[A-Z]/.test(pass) ? 1 : 0) + (/\d/.test(pass) ? 1 : 0) + (/[^A-Za-z0-9]/.test(pass) ? 1 : 0);
                        const c = strength >= 4 ? T.success : strength >= 3 ? T.accent : strength >= 2 ? T.warning : T.danger;
                        return <div key={i} style={{flex:1,height:3,borderRadius:2,background: i <= strength ? c : T.glass2,transition:"all 0.3s ease"}}/>;
                      })}
                    </div>
                    <p style={{fontSize:10,color:T.textDim}}>
                      {(() => { const s = (pass.length >= 6 ? 1 : 0) + (/[A-Z]/.test(pass) ? 1 : 0) + (/\d/.test(pass) ? 1 : 0) + (/[^A-Za-z0-9]/.test(pass) ? 1 : 0);
                        return s >= 4 ? "Strong password" : s >= 3 ? "Good password" : s >= 2 ? "Fair \u2014 add uppercase or special char" : "Weak \u2014 too short or simple"; })()}
                    </p>
                  </div>
                )}
              </>
            )}

            {mode === "login" && (
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
                <label onClick={() => setRememberMe(p => !p)} style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",userSelect:"none"}}>
                  <div style={{width:18,height:18,borderRadius:5,border:`1.5px solid ${rememberMe ? accentColor : T.border}`,background: rememberMe ? `${accentColor}20` : T.glass,display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.2s ease"}}>
                    {rememberMe && <CheckCircle size={12} color={accentColor}/>}
                  </div>
                  <span style={{color: rememberMe ? T.text : T.textMuted,fontSize:13,transition:"color 0.2s ease"}}>Remember me</span>
                </label>
                <span onClick={() => switchMode("forgot")} style={{color:accentColor,fontSize:13,cursor:"pointer",fontWeight:500}}>Forgot password?</span>
              </div>
            )}

            {mode === "signup" && (
              <div onClick={() => setAgreeTerms(p => !p)} style={{display:"flex",alignItems:"flex-start",gap:8,marginBottom:20,cursor:"pointer",userSelect:"none"}}>
                <div style={{width:18,height:18,borderRadius:5,border:`1.5px solid ${agreeTerms ? accentColor : T.border}`,background: agreeTerms ? `${accentColor}20` : T.glass,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:1,transition:"all 0.2s ease"}}>
                  {agreeTerms && <CheckCircle size={12} color={accentColor}/>}
                </div>
                <span style={{color: agreeTerms ? T.text : T.textMuted,fontSize:12,lineHeight:1.5,transition:"color 0.2s ease"}}>
                  I agree to the <span style={{color:accentColor,fontWeight:500}}>Terms of Service</span> and <span style={{color:accentColor,fontWeight:500}}>Privacy Policy</span>
                </span>
              </div>
            )}
            {errors.terms && mode === "signup" && (
              <p style={{color:T.danger,fontSize:11,marginTop:-14,marginBottom:14,paddingLeft:26}}>{errors.terms}</p>
            )}

            {/* Submit button for login and signup (forgot has its own above) */}
            {mode !== "forgot" && (
              <Btn onClick={handleSubmit} loading={loading}
                style={{background: role === "doctor" ? "linear-gradient(135deg,#3b82f6,#06b6d4)" : T.gradient1,
                  boxShadow:`0 8px 30px ${accentGlow}`}}>
                {loading
                  ? (mode === "signup" ? "Creating Account..." : "Authenticating...")
                  : mode === "signup"
                    ? `Create ${role === "doctor" ? "Doctor" : "User"} Account`
                    : `Sign In as ${role === "doctor" ? "Doctor" : "User"}`}
              </Btn>
            )}

            {/* Bottom toggle links */}
            {mode !== "forgot" && (
              <div style={{textAlign:"center",marginTop:20}}>
                {mode === "login" ? (
                  <>
                    <span style={{color:T.textDim,fontSize:13}}>Don't have an account? </span>
                    <span onClick={() => switchMode("signup")} style={{color:accentColor,fontSize:13,fontWeight:600,cursor:"pointer"}}>Create Account</span>
                  </>
                ) : (
                  <>
                    <span style={{color:T.textDim,fontSize:13}}>Already have an account? </span>
                    <span onClick={() => switchMode("login")} style={{color:accentColor,fontSize:13,fontWeight:600,cursor:"pointer"}}>Sign In</span>
                  </>
                )}
              </div>
            )}
          </GlassCard>
        )}

        <div style={{textAlign:"center",marginTop:20,display:"flex",justifyContent:"center",gap:16,flexWrap:"wrap"}}>
          {["HIPAA Compliant","SOC 2 Certified","End-to-End Encrypted","SHAP Explainable AI"].map(t => (
            <span key={t} style={{color:T.textDim,fontSize:10}}>{t}</span>
          ))}
        </div>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════
// BOTTOM NAV
// ════════════════════════════════════════════
const BottomNav = ({ screen, navigate, items }) => (
  <div style={{
    position:"fixed",bottom:0,left:0,right:0,zIndex:100,
    background:"rgba(10,14,26,0.95)",backdropFilter:"blur(20px)",
    borderTop:`1px solid ${T.border}`,padding:"8px 0 20px",
    display:"flex",justifyContent:"space-around",maxWidth:480,margin:"0 auto"
  }}>
    {items.map(({ id, icon:Ic, label }) => (
      <div key={id} onClick={() => navigate(id)} style={{
        display:"flex",flexDirection:"column",alignItems:"center",gap:4,
        cursor:"pointer",padding:"4px 12px",borderRadius:12
      }}>
        <div style={{padding:6,borderRadius:12,background: screen === id ? `${T.primary}20` : "transparent",transition:"all 0.3s ease"}}>
          <Ic size={20} color={screen === id ? T.primaryLight : T.textDim}/>
        </div>
        <span style={{fontSize:10,fontWeight:600,color: screen === id ? T.primaryLight : T.textDim}}>{label}</span>
      </div>
    ))}
  </div>
);

// ════════════════════════════════════════════
// STABLE INPUT COMPONENTS (defined outside PatientApp to prevent re-creation on state change)
// ════════════════════════════════════════════
const BioField = ({ k, label, unit, placeholder, value, onValueChange }) => (
  <div style={{position:"relative"}}>
    <input type="text" inputMode="decimal" placeholder={placeholder || "—"} value={value}
      onChange={e => {
        const val = e.target.value;
        if (val === "" || /^[0-9]*\.?[0-9]*$/.test(val)) {
          onValueChange(k, val);
        }
      }}
      style={{width:"100%",padding:"12px 14px",paddingTop:22,background:T.glass,border:`1px solid ${T.border}`,
        borderRadius:12,color:T.text,fontSize:14,fontFamily:"inherit",outline:"none",
        transition:"border-color 0.3s ease",boxSizing:"border-box",MozAppearance:"textfield",WebkitAppearance:"none"}}
      onFocus={e => e.target.style.borderColor=T.primary}
      onBlur={e => e.target.style.borderColor=T.border}/>
    <span style={{position:"absolute",top:6,left:14,fontSize:9,color:T.textDim,fontWeight:600,textTransform:"uppercase",letterSpacing:0.5}}>{label}{unit ? ` (${unit})` : ""}</span>
  </div>
);

const BioPanel = ({ id, icon: Ic, title, color, expandedPanel, setExpandedPanel, children }) => {
  const isOpen = expandedPanel === id;
  return (
    <GlassCard style={{marginBottom:10,padding:0,overflow:"hidden",border:`1px solid ${isOpen ? color : T.border}20`,transition:"all 0.3s ease"}}>
      <div onClick={() => setExpandedPanel(isOpen ? null : id)}
        style={{display:"flex",alignItems:"center",gap:10,padding:16,cursor:"pointer",background: isOpen ? `${color}08` : "transparent"}}>
        <div style={{width:32,height:32,borderRadius:10,background:`${color}15`,display:"flex",alignItems:"center",justifyContent:"center"}}>
          <Ic size={16} color={color}/>
        </div>
        <span style={{flex:1,color:T.text,fontSize:14,fontWeight:700}}>{title}</span>
        {isOpen ? <ChevronUp size={16} color={T.textDim}/> : <ChevronDown size={16} color={T.textDim}/>}
      </div>
      {isOpen && <div style={{padding:"0 16px 16px",animation:"fadeIn 0.3s ease"}}>{children}</div>}
    </GlassCard>
  );
};

// ════════════════════════════════════════════
// PATIENT APP
// ════════════════════════════════════════════
const PatientApp = ({ onLogout, userName }) => {
  const [screen, setScreen] = useState("home");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [expandedSections, setExpandedSections] = useState({conditions:true});
  const [expandedDisease, setExpandedDisease] = useState(null);
  const [animateIn, setAnimateIn] = useState(true);
  const [wearableConnected] = useState(true);
  const fileRef = useRef(null);
  const wearableCsvRef = useRef(null);

  // API-driven state
  const [apiResult, setApiResult] = useState(null);
  const [backendOnline, setBackendOnline] = useState(null);
  const [manualWearable, setManualWearable] = useState({
    heart_rate:"", spo2:"", hrv:"", steps:"", sleep_hours:"",
    sleep_deep:"", sleep_light:"", sleep_rem:"", calories:"",
    stress:"", skin_temp:"", resp_rate:""
  });
  const [wearableCsvData, setWearableCsvData] = useState(null);
  const [wearableSaved, setWearableSaved] = useState(false);
  const [realFile, setRealFile] = useState(null);

  // Upload flow state
  const [uploadMode, setUploadMode] = useState(null); // null | "file" | "manual"
  const [manualBio, setManualBio] = useState({
    // Basic
    age:"", sex:"M", blood_pressure:"", bmi:"",
    // Diabetes
    fasting_glucose:"", hba1c:"", insulin:"",
    // Lipid
    total_cholesterol:"", hdl:"", ldl:"", triglycerides:"",
    // CBC (expanded to match GitHub LAB_FEATURES)
    hemoglobin:"", wbc:"", platelets:"", rbc:"", hematocrit:"",
    mcv:"", mch:"", mchc:"", rdw:"",
    neutrophils:"", lymphocytes:"", monocytes:"", eosinophils:"",
    // Liver
    alt:"", ast:"", total_bilirubin:"", albumin:"",
    // Kidney
    serum_creatinine:"", blood_urea:"", sodium:"", potassium:"",
    // Thyroid
    tsh:"", t3:"", t4:"",
    // Vitamins
    vitamin_d:"", b12:"", iron:""
  });
  const [expandedPanel, setExpandedPanel] = useState("basic");
  const [healthScore, setHealthScore] = useState(0);

  // ── Compute health score from biomarker values ──
  const computeHealthScore = (bio) => {
    const v = (k) => { const n = parseFloat(bio[k]); return isNaN(n) ? null : n; };
    let totalPenalty = 0;
    let factors = 0;

    // Diabetes markers
    const glucose = v("fasting_glucose");
    if (glucose !== null) { factors++;
      if (glucose > 126) totalPenalty += 30;
      else if (glucose > 100) totalPenalty += 15;
      else totalPenalty += 0;
    }
    const hba1c = v("hba1c");
    if (hba1c !== null) { factors++;
      if (hba1c > 6.5) totalPenalty += 30;
      else if (hba1c > 5.7) totalPenalty += 15;
      else totalPenalty += 0;
    }

    // Lipid markers
    const ldl = v("ldl");
    if (ldl !== null) { factors++;
      if (ldl > 160) totalPenalty += 25;
      else if (ldl > 130) totalPenalty += 12;
      else totalPenalty += 0;
    }
    const hdl = v("hdl");
    if (hdl !== null) { factors++;
      if (hdl < 40) totalPenalty += 20;
      else if (hdl < 50) totalPenalty += 8;
      else totalPenalty += 0;
    }
    const trig = v("triglycerides");
    if (trig !== null) { factors++;
      if (trig > 200) totalPenalty += 20;
      else if (trig > 150) totalPenalty += 10;
      else totalPenalty += 0;
    }
    const chol = v("total_cholesterol");
    if (chol !== null) { factors++;
      if (chol > 240) totalPenalty += 20;
      else if (chol > 200) totalPenalty += 8;
      else totalPenalty += 0;
    }

    // Blood pressure
    const bp = v("blood_pressure");
    if (bp !== null) { factors++;
      if (bp > 140) totalPenalty += 25;
      else if (bp > 120) totalPenalty += 10;
      else totalPenalty += 0;
    }

    // BMI
    const bmi = v("bmi");
    if (bmi !== null) { factors++;
      if (bmi > 30) totalPenalty += 20;
      else if (bmi > 25) totalPenalty += 8;
      else totalPenalty += 0;
    }

    // Liver markers
    const alt = v("alt");
    if (alt !== null) { factors++;
      if (alt > 56) totalPenalty += 20;
      else if (alt > 40) totalPenalty += 8;
    }

    // Kidney markers
    const creat = v("serum_creatinine");
    if (creat !== null) { factors++;
      if (creat > 1.3) totalPenalty += 20;
      else if (creat > 1.1) totalPenalty += 8;
    }

    // Thyroid
    const tsh = v("tsh");
    if (tsh !== null) { factors++;
      if (tsh > 4.5 || tsh < 0.4) totalPenalty += 18;
      else if (tsh > 4.0 || tsh < 0.5) totalPenalty += 6;
    }

    // Hemoglobin
    const hb = v("hemoglobin");
    if (hb !== null) { factors++;
      const isMale = bio.sex === "M";
      if ((isMale && hb < 13) || (!isMale && hb < 12)) totalPenalty += 18;
      else if ((isMale && hb < 14) || (!isMale && hb < 12.5)) totalPenalty += 6;
    }

    // Vitamin D
    const vitD = v("vitamin_d");
    if (vitD !== null) { factors++;
      if (vitD < 20) totalPenalty += 12;
      else if (vitD < 30) totalPenalty += 5;
    }

    // Age factor — older age adds mild risk
    const age = v("age");
    if (age !== null) { factors++;
      if (age > 60) totalPenalty += 10;
      else if (age > 45) totalPenalty += 5;
      else totalPenalty += 0;
    }

    if (factors === 0) return 0; // no data entered
    const avgPenalty = totalPenalty / factors;
    // Use balanced multiplier: 2.0 gives realistic spread
    // Normal values → ~100, borderline → 70-85, abnormal → 40-65, critical → 10-35
    const score = Math.max(10, Math.min(100, Math.round(100 - avgPenalty * 2.0)));
    return score;
  };

  // ── Load PDF.js library dynamically from CDN ──
  const loadPdfJs = async () => {
    if (window.pdfjsLib) return window.pdfjsLib;
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      script.onload = () => {
        const lib = window.pdfjsLib;
        lib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        resolve(lib);
      };
      script.onerror = () => reject(new Error("Failed to load PDF.js"));
      document.head.appendChild(script);
    });
  };

  // ── Biomarker regex patterns used for text extraction ──
  const biomarkerPatterns = [
    { key: "fasting_glucose", patterns: [/fasting\s*(?:blood\s*)?glucose[:\s\-]*(\d+\.?\d*)/i, /glucose[,:\s\-]*(?:fasting)?[:\s]*(\d+\.?\d*)/i, /FBS[:\s\-]*(\d+\.?\d*)/i, /blood\s*sugar[:\s\-]*(\d+\.?\d*)/i, /plasma\s*glucose[:\s\-]*(\d+\.?\d*)/i, /random\s*glucose[:\s\-]*(\d+\.?\d*)/i] },
    { key: "hba1c", patterns: [/hba1c[:\s\-]*(\d+\.?\d*)/i, /HbA1[cC][:\s\-]*(\d+\.?\d*)/i, /glycated\s*h[ae]moglobin[:\s\-]*(\d+\.?\d*)/i, /A1[cC][:\s\-]*(\d+\.?\d*)/i, /glycosylated[:\s\-]*(\d+\.?\d*)/i] },
    { key: "total_cholesterol", patterns: [/total\s*cholesterol[:\s\-]*(\d+\.?\d*)/i, /cholesterol[,:\s\-]*(?:total)?[:\s]*(\d+\.?\d*)/i, /T[\.\s]?Chol[:\s\-]*(\d+)/i, /serum\s*cholesterol[:\s\-]*(\d+)/i] },
    { key: "hdl", patterns: [/HDL[- ]?(?:cholesterol)?[:\s\-]*(\d+\.?\d*)/i, /high\s*density\s*lipoprotein[:\s\-]*(\d+\.?\d*)/i, /HDL[\s\-]?C[:\s\-]*(\d+\.?\d*)/i] },
    { key: "ldl", patterns: [/LDL[- ]?(?:cholesterol)?[:\s\-]*(\d+\.?\d*)/i, /low\s*density\s*lipoprotein[:\s\-]*(\d+\.?\d*)/i, /LDL[\s\-]?C[:\s\-]*(\d+\.?\d*)/i] },
    { key: "triglycerides", patterns: [/triglycerides?[:\s\-]*(\d+\.?\d*)/i, /TG[:\s\-]*(\d+\.?\d*)/i, /trigs?[:\s\-]*(\d+\.?\d*)/i, /TRIG[:\s\-]*(\d+\.?\d*)/i] },
    { key: "hemoglobin", patterns: [/h[ae]moglobin[:\s\-]*(\d+\.?\d*)/i, /Hb[:\s\-]*(\d+\.?\d*)\s*(?:g|gm|g\/)/i, /HGB[:\s\-]*(\d+\.?\d*)/i, /Hgb[:\s\-]*(\d+\.?\d*)/i] },
    { key: "blood_pressure", patterns: [/(?:systolic|SBP)[:\s\-]*(\d+)/i, /BP[:\s\-]*(\d+)\s*\/\s*\d+/i, /blood\s*pressure[:\s\-]*(\d+)/i, /(\d{2,3})\s*\/\s*\d{2,3}\s*(?:mm\s*Hg|mmHg)/i] },
    { key: "bmi", patterns: [/BMI[:\s\-]*(\d+\.?\d*)/i, /body\s*mass\s*index[:\s\-]*(\d+\.?\d*)/i] },
    { key: "alt", patterns: [/ALT[:\s\-]*(\d+\.?\d*)/i, /SGPT[:\s\-]*(\d+\.?\d*)/i, /alanine\s*(?:amino)?transaminase[:\s\-]*(\d+\.?\d*)/i] },
    { key: "ast", patterns: [/AST[:\s\-]*(\d+\.?\d*)/i, /SGOT[:\s\-]*(\d+\.?\d*)/i, /aspartate\s*(?:amino)?transaminase[:\s\-]*(\d+\.?\d*)/i] },
    { key: "serum_creatinine", patterns: [/creatinine[:\s\-]*(\d+\.?\d*)/i, /s[\.\s]?creatinine[:\s\-]*(\d+\.?\d*)/i, /serum\s*creatinine[:\s\-]*(\d+\.?\d*)/i] },
    { key: "blood_urea", patterns: [/blood\s*urea[:\s\-]*(\d+\.?\d*)/i, /BUN[:\s\-]*(\d+\.?\d*)/i, /urea\s*(?:nitrogen)?[:\s\-]*(\d+\.?\d*)/i] },
    { key: "tsh", patterns: [/TSH[:\s\-]*(\d+\.?\d*)/i, /thyroid\s*stimulating[:\s\-]*(\d+\.?\d*)/i] },
    { key: "vitamin_d", patterns: [/vitamin\s*D[23]?[:\s\-]*(\d+\.?\d*)/i, /25[\s\-]?OH[\s\-]?(?:vitamin\s*)?D[:\s\-]*(\d+\.?\d*)/i, /vit[\.\s]?D[:\s\-]*(\d+\.?\d*)/i, /cholecalciferol[:\s\-]*(\d+\.?\d*)/i] },
    { key: "wbc", patterns: [/WBC[:\s\-]*(\d+\.?\d*)/i, /white\s*(?:blood\s*)?cell[s]?\s*(?:count)?[:\s\-]*(\d+\.?\d*)/i, /leucocyte[s]?[:\s\-]*(\d+\.?\d*)/i, /total\s*WBC[:\s\-]*(\d+\.?\d*)/i] },
    { key: "platelets", patterns: [/platelet[s]?\s*(?:count)?[:\s\-]*(\d+\.?\d*)/i, /PLT[:\s\-]*(\d+\.?\d*)/i, /thrombocyte[:\s\-]*(\d+\.?\d*)/i] },
    { key: "rbc", patterns: [/RBC[:\s\-]*(\d+\.?\d*)/i, /red\s*(?:blood\s*)?cell[s]?\s*(?:count)?[:\s\-]*(\d+\.?\d*)/i, /erythrocyte[s]?[:\s\-]*(\d+\.?\d*)/i] },
    { key: "insulin", patterns: [/(?:fasting\s*)?insulin[:\s\-]*(\d+\.?\d*)/i] },
    { key: "sodium", patterns: [/sodium[:\s\-]*(\d+\.?\d*)/i, /Na\+?[:\s\-]*(\d+\.?\d*)/i, /serum\s*sodium[:\s\-]*(\d+\.?\d*)/i] },
    { key: "potassium", patterns: [/potassium[:\s\-]*(\d+\.?\d*)/i, /K\+?[:\s\-]*(\d+\.?\d*)/i, /serum\s*potassium[:\s\-]*(\d+\.?\d*)/i] },
    { key: "iron", patterns: [/(?:serum\s*)?iron[:\s\-]*(\d+\.?\d*)/i, /Fe[:\s\-]*(\d+\.?\d*)/i] },
    { key: "b12", patterns: [/(?:vitamin\s*)?B12[:\s\-]*(\d+\.?\d*)/i, /cobalamin[:\s\-]*(\d+\.?\d*)/i, /cyanocobalamin[:\s\-]*(\d+\.?\d*)/i] },
    { key: "total_bilirubin", patterns: [/(?:total\s*)?bilirubin[:\s\-]*(\d+\.?\d*)/i, /T[\.\s]?Bil[:\s\-]*(\d+\.?\d*)/i] },
    { key: "albumin", patterns: [/albumin[:\s\-]*(\d+\.?\d*)/i, /serum\s*albumin[:\s\-]*(\d+\.?\d*)/i] },
    { key: "hematocrit", patterns: [/hematocrit[:\s\-]*(\d+\.?\d*)/i, /HCT[:\s\-]*(\d+\.?\d*)/i, /PCV[:\s\-]*(\d+\.?\d*)/i, /packed\s*cell\s*volume[:\s\-]*(\d+\.?\d*)/i] },
    { key: "t3", patterns: [/(?:total\s*)?T3[:\s\-]*(\d+\.?\d*)/i, /triiodothyronine[:\s\-]*(\d+\.?\d*)/i] },
    { key: "t4", patterns: [/(?:total\s*)?T4[:\s\-]*(\d+\.?\d*)/i, /thyroxine[:\s\-]*(\d+\.?\d*)/i] },
    { key: "mcv", patterns: [/MCV[:\s\-]*(\d+\.?\d*)/i, /mean\s*(?:corpuscular|cell)\s*volume[:\s\-]*(\d+\.?\d*)/i] },
    { key: "mch", patterns: [/MCH[:\s\-]*(\d+\.?\d*)/i, /mean\s*(?:corpuscular|cell)\s*h[ae]moglobin[:\s\-]*(\d+\.?\d*)/i] },
    { key: "rdw", patterns: [/RDW[:\s\-]*(\d+\.?\d*)/i, /red\s*cell\s*distribution[:\s\-]*(\d+\.?\d*)/i] },
    { key: "esr", patterns: [/ESR[:\s\-]*(\d+\.?\d*)/i, /erythrocyte\s*sedimentation[:\s\-]*(\d+\.?\d*)/i] },
  ];

  // ── CSV header → biomarker key mapping ──
  const csvHeaderMap = {
    "fasting_glucose": "fasting_glucose", "glucose": "fasting_glucose", "fbs": "fasting_glucose", "blood_sugar": "fasting_glucose", "plasma_glucose": "fasting_glucose",
    "hba1c": "hba1c", "a1c": "hba1c", "glycated_hemoglobin": "hba1c",
    "total_cholesterol": "total_cholesterol", "cholesterol": "total_cholesterol", "tc": "total_cholesterol", "t_chol": "total_cholesterol",
    "hdl": "hdl", "hdl_cholesterol": "hdl", "hdl_c": "hdl",
    "ldl": "ldl", "ldl_cholesterol": "ldl", "ldl_c": "ldl",
    "triglycerides": "triglycerides", "tg": "triglycerides", "trig": "triglycerides",
    "hemoglobin": "hemoglobin", "hb": "hemoglobin", "hgb": "hemoglobin", "haemoglobin": "hemoglobin",
    "blood_pressure": "blood_pressure", "systolic": "blood_pressure", "sbp": "blood_pressure", "bp": "blood_pressure", "systolic_bp": "blood_pressure",
    "bmi": "bmi", "body_mass_index": "bmi",
    "alt": "alt", "sgpt": "alt", "alanine_transaminase": "alt",
    "ast": "ast", "sgot": "ast", "aspartate_transaminase": "ast",
    "creatinine": "serum_creatinine", "serum_creatinine": "serum_creatinine", "s_creatinine": "serum_creatinine",
    "blood_urea": "blood_urea", "bun": "blood_urea", "urea": "blood_urea", "urea_nitrogen": "blood_urea",
    "tsh": "tsh", "thyroid_stimulating_hormone": "tsh",
    "vitamin_d": "vitamin_d", "vit_d": "vitamin_d", "25_oh_d": "vitamin_d",
    "wbc": "wbc", "white_blood_cells": "wbc", "total_wbc": "wbc", "leucocytes": "wbc",
    "platelets": "platelets", "plt": "platelets", "platelet_count": "platelets",
    "rbc": "rbc", "red_blood_cells": "rbc", "erythrocytes": "rbc",
    "insulin": "insulin", "fasting_insulin": "insulin",
    "sodium": "sodium", "na": "sodium", "serum_sodium": "sodium",
    "potassium": "potassium", "k": "potassium", "serum_potassium": "potassium",
    "iron": "iron", "fe": "iron", "serum_iron": "iron",
    "b12": "b12", "vitamin_b12": "b12", "cobalamin": "b12",
    "bilirubin": "total_bilirubin", "total_bilirubin": "total_bilirubin", "t_bil": "total_bilirubin",
    "albumin": "albumin", "serum_albumin": "albumin",
    "hematocrit": "hematocrit", "hct": "hematocrit", "pcv": "hematocrit",
    "t3": "t3", "t4": "t4", "mcv": "mcv", "mch": "mch", "rdw": "rdw", "esr": "esr",
    "age": "age",
  };

  // ── Extract biomarker values from plain text ──
  const extractBiomarkersFromText = (text) => {
    const bio = {};

    // First try CSV parsing (header row + value rows)
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if (lines.length >= 2) {
      const delim = lines[0].includes(",") ? "," : lines[0].includes("\t") ? "\t" : null;
      if (delim) {
        const headers = lines[0].split(delim).map(h => h.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_"));
        for (let i = 1; i < lines.length; i++) {
          const vals = lines[i].split(delim).map(v => v.trim());
          headers.forEach((h, j) => {
            if (vals[j] && !isNaN(parseFloat(vals[j]))) {
              const mappedKey = csvHeaderMap[h];
              if (mappedKey && !bio[mappedKey]) bio[mappedKey] = parseFloat(vals[j]);
            }
          });
        }
      }
    }

    // Then regex-based extraction from free text (for PDF text, lab reports, etc.)
    biomarkerPatterns.forEach(({ key, patterns: pats }) => {
      if (bio[key]) return; // already found via CSV
      for (const pat of pats) {
        const m = text.match(pat);
        if (m) {
          const val = parseFloat(m[1]);
          if (!isNaN(val) && val > 0) { bio[key] = val; break; }
        }
      }
    });

    // Detect sex/gender
    if (/\b(male|man|boy)\b/i.test(text) && !/female/i.test(text)) bio.sex = "M";
    else if (/\b(female|woman|girl)\b/i.test(text)) bio.sex = "F";

    // Detect age
    const ageMatch = text.match(/age[:\s\-]*(\d+)/i) || text.match(/(\d+)\s*(?:years?\s*old|yrs?\s*old|y\/o)/i);
    if (ageMatch && !bio.age) bio.age = parseInt(ageMatch[1]);

    return bio;
  };

  // ── Parse uploaded file client-side to extract biomarker values ──
  // Supports: PDF (via pdf.js), CSV, TXT, and other text-based formats
  const parseFileForBiomarkers = async (file) => {
    try {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

      if (isPdf) {
        // ── PDF: use pdf.js to extract text ──
        console.log("Parsing PDF file:", file.name);
        const pdfjsLib = await loadPdfJs();
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
        let fullText = "";
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          // Join items with spaces, preserving line structure
          let lastY = null;
          content.items.forEach(item => {
            if (lastY !== null && Math.abs(item.transform[5] - lastY) > 5) {
              fullText += "\n"; // new line when Y position changes
            }
            fullText += item.str + " ";
            lastY = item.transform[5];
          });
          fullText += "\n";
        }
        console.log("PDF text extracted, length:", fullText.length);
        console.log("PDF text preview:", fullText.substring(0, 500));
        const bio = extractBiomarkersFromText(fullText);
        console.log("Parsed biomarkers from PDF:", bio);
        return bio;
      } else {
        // ── CSV / TXT / other text files ──
        const text = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result || "");
          reader.onerror = () => reject(new Error("File read failed"));
          reader.readAsText(file);
        });
        console.log("Text file read, length:", text.length);
        const bio = extractBiomarkersFromText(text);
        console.log("Parsed biomarkers from text:", bio);
        return bio;
      }
    } catch (e) {
      console.error("File parsing error:", e);
      return {};
    }
  };

  // ── Compute dynamic disease risks from biomarker values ──
  const computeDiseaseRisks = (bio) => {
    const v = (k) => { const n = parseFloat(bio[k]); return isNaN(n) ? null : n; };
    const risks = DISEASE_RISKS.map(d => ({...d, shapValues: [...d.shapValues]}));

    // Type 2 Diabetes
    const diabetes = risks.find(r => r.disease.includes("Diabetes"));
    if (diabetes) {
      let risk = 10;
      const glucose = v("fasting_glucose"), hba1c = v("hba1c"), bmi = v("bmi");
      if (glucose !== null) { if (glucose > 126) risk += 35; else if (glucose > 100) risk += 18; }
      if (hba1c !== null) { if (hba1c > 6.5) risk += 30; else if (hba1c > 5.7) risk += 15; }
      if (bmi !== null) { if (bmi > 30) risk += 10; else if (bmi > 25) risk += 5; }
      diabetes.risk = Math.min(95, Math.max(5, risk));
      diabetes.severity = risk >= 50 ? "high" : risk >= 25 ? "medium" : "low";
      diabetes.factors = [];
      if (glucose !== null) diabetes.factors.push(`Fasting glucose ${glucose} mg/dL ${glucose > 126 ? "— diabetic range" : glucose > 100 ? "— pre-diabetic" : "— normal"}`);
      if (hba1c !== null) diabetes.factors.push(`HbA1c ${hba1c}% ${hba1c > 6.5 ? "— diabetic" : hba1c > 5.7 ? "— pre-diabetic" : "— normal"}`);
      if (bmi !== null) diabetes.factors.push(`BMI ${bmi} ${bmi > 30 ? "— obese" : bmi > 25 ? "— overweight" : "— normal"}`);
    }

    // Hypertension
    const hyper = risks.find(r => r.disease.includes("Hypertension"));
    if (hyper) {
      let risk = 8;
      const bp = v("blood_pressure"), ldl = v("ldl"), trig = v("triglycerides"), bmi = v("bmi");
      if (bp !== null) { if (bp > 140) risk += 40; else if (bp > 130) risk += 25; else if (bp > 120) risk += 12; }
      if (ldl !== null) { if (ldl > 160) risk += 10; else if (ldl > 130) risk += 5; }
      if (trig !== null && trig > 150) risk += 5;
      if (bmi !== null && bmi > 30) risk += 5;
      hyper.risk = Math.min(95, Math.max(5, risk));
      hyper.severity = risk >= 50 ? "high" : risk >= 25 ? "medium" : "low";
      hyper.factors = [];
      if (bp !== null) hyper.factors.push(`Systolic BP ${bp} mmHg ${bp > 140 ? "— Stage 2 hypertension" : bp > 130 ? "— Stage 1 hypertension" : bp > 120 ? "— elevated" : "— normal"}`);
      if (ldl !== null) hyper.factors.push(`LDL ${ldl} mg/dL — ${ldl > 160 ? "high" : ldl > 130 ? "borderline" : "normal"}`);
      if (trig !== null) hyper.factors.push(`Triglycerides ${trig} mg/dL — ${trig > 200 ? "high" : trig > 150 ? "borderline" : "normal"}`);
    }

    // Coronary Artery Disease
    const cad = risks.find(r => r.disease.includes("Coronary"));
    if (cad) {
      let risk = 5;
      const ldl = v("ldl"), chol = v("total_cholesterol"), trig = v("triglycerides"), bp = v("blood_pressure"), hba1c = v("hba1c");
      if (ldl !== null) { if (ldl > 160) risk += 20; else if (ldl > 130) risk += 10; }
      if (chol !== null) { if (chol > 240) risk += 15; else if (chol > 200) risk += 8; }
      if (trig !== null) { if (trig > 200) risk += 10; else if (trig > 150) risk += 5; }
      if (bp !== null && bp > 130) risk += 10;
      if (hba1c !== null && hba1c > 5.7) risk += 8;
      cad.risk = Math.min(95, Math.max(5, risk));
      cad.severity = risk >= 50 ? "high" : risk >= 25 ? "medium" : "low";
      cad.factors = [];
      if (ldl !== null) cad.factors.push(`LDL ${ldl} mg/dL — ${ldl > 160 ? "high cardiovascular risk" : ldl > 130 ? "borderline" : "optimal"}`);
      if (chol !== null) cad.factors.push(`Total cholesterol ${chol} mg/dL — ${chol > 240 ? "high" : chol > 200 ? "borderline" : "desirable"}`);
      if (trig !== null) cad.factors.push(`Triglycerides ${trig} mg/dL — ${trig > 200 ? "high" : trig > 150 ? "borderline" : "normal"}`);
    }

    // Metabolic Syndrome (NCEP criteria: need 3 of 5)
    const metS = risks.find(r => r.disease.includes("Metabolic"));
    if (metS) {
      let criteria = 0;
      const glucose = v("fasting_glucose"), trig = v("triglycerides"), hdl = v("hdl"), bp = v("blood_pressure"), bmi = v("bmi");
      if (glucose !== null && glucose >= 100) criteria++;
      if (trig !== null && trig >= 150) criteria++;
      if (hdl !== null && hdl < 40) criteria++;
      if (bp !== null && bp >= 130) criteria++;
      if (bmi !== null && bmi >= 30) criteria++;
      const risk = criteria >= 4 ? 80 : criteria >= 3 ? 60 : criteria >= 2 ? 35 : criteria >= 1 ? 15 : 5;
      metS.risk = risk;
      metS.severity = risk >= 50 ? "high" : risk >= 25 ? "medium" : "low";
      metS.factors = [`${criteria}/5 Metabolic Syndrome criteria met`];
      if (glucose !== null) metS.factors.push(`Fasting glucose ${glucose} mg/dL ${glucose >= 100 ? "(meets criterion)" : "(normal)"}`);
      if (trig !== null) metS.factors.push(`Triglycerides ${trig} mg/dL ${trig >= 150 ? "(meets criterion)" : "(normal)"}`);
      if (hdl !== null) metS.factors.push(`HDL ${hdl} mg/dL ${hdl < 40 ? "(meets criterion)" : "(normal)"}`);
    }

    // Anaemia
    const anaemia = risks.find(r => r.disease.includes("Anaemia") || r.disease.includes("Anemia"));
    if (anaemia) {
      let risk = 5;
      const hb = v("hemoglobin");
      const isMale = bio.sex === "M";
      if (hb !== null) {
        if ((isMale && hb < 13) || (!isMale && hb < 12)) risk = 65;
        else if ((isMale && hb < 14) || (!isMale && hb < 12.5)) risk = 30;
        else risk = 5;
      }
      anaemia.risk = risk;
      anaemia.severity = risk >= 50 ? "high" : risk >= 25 ? "medium" : "low";
      if (hb !== null) anaemia.factors = [`Hemoglobin ${hb} g/dL — ${risk > 50 ? "low, anaemia likely" : risk > 20 ? "borderline" : "normal range"}`];
    }

    // Chronic Kidney Disease
    const ckd = risks.find(r => r.disease.includes("Kidney"));
    if (ckd) {
      let risk = 5;
      const creat = v("serum_creatinine"), urea = v("blood_urea"), bp = v("blood_pressure");
      if (creat !== null) { if (creat > 1.5) risk += 35; else if (creat > 1.3) risk += 18; else if (creat > 1.1) risk += 8; }
      if (urea !== null) { if (urea > 40) risk += 15; else if (urea > 20) risk += 5; }
      if (bp !== null && bp > 140) risk += 10;
      ckd.risk = Math.min(95, Math.max(5, risk));
      ckd.severity = risk >= 50 ? "high" : risk >= 25 ? "medium" : "low";
      ckd.factors = [];
      if (creat !== null) ckd.factors.push(`Creatinine ${creat} mg/dL — ${creat > 1.5 ? "elevated" : creat > 1.1 ? "borderline" : "normal"}`);
      if (urea !== null) ckd.factors.push(`Blood urea ${urea} mg/dL — ${urea > 40 ? "high" : urea > 20 ? "borderline" : "normal"}`);
    }

    // Liver Disease (NAFLD)
    const liver = risks.find(r => r.disease.includes("Liver"));
    if (liver) {
      let risk = 5;
      const alt_v = v("alt"), ast_v = v("ast"), trig = v("triglycerides"), bmi = v("bmi");
      if (alt_v !== null) { if (alt_v > 56) risk += 25; else if (alt_v > 40) risk += 12; }
      if (ast_v !== null) { if (ast_v > 40) risk += 15; else if (ast_v > 35) risk += 5; }
      if (trig !== null && trig > 200) risk += 8;
      if (bmi !== null && bmi > 30) risk += 8;
      liver.risk = Math.min(95, Math.max(5, risk));
      liver.severity = risk >= 50 ? "high" : risk >= 25 ? "medium" : "low";
      liver.factors = [];
      if (alt_v !== null) liver.factors.push(`ALT ${alt_v} U/L — ${alt_v > 56 ? "elevated" : alt_v > 40 ? "borderline" : "normal"}`);
      if (ast_v !== null) liver.factors.push(`AST ${ast_v} U/L — ${ast_v > 40 ? "elevated" : "normal"}`);
    }

    // Thyroid Disorder
    const thyroid = risks.find(r => r.disease.includes("Thyroid"));
    if (thyroid) {
      let risk = 5;
      const tsh_v = v("tsh");
      if (tsh_v !== null) {
        if (tsh_v > 10 || tsh_v < 0.1) risk = 70;
        else if (tsh_v > 4.5 || tsh_v < 0.4) risk = 45;
        else if (tsh_v > 4.0 || tsh_v < 0.5) risk = 20;
        else risk = 5;
      }
      thyroid.risk = risk;
      thyroid.severity = risk >= 50 ? "high" : risk >= 25 ? "medium" : "low";
      if (tsh_v !== null) thyroid.factors = [`TSH ${tsh_v} mIU/L — ${tsh_v > 4.5 ? "hypothyroid" : tsh_v < 0.4 ? "hyperthyroid" : "euthyroid (normal)"}`];
    }

    // Sleep Apnea
    const sleep = risks.find(r => r.disease.includes("Sleep"));
    if (sleep) {
      let risk = 10;
      const bmi = v("bmi"), bp = v("blood_pressure");
      if (bmi !== null && bmi > 35) risk += 25;
      else if (bmi !== null && bmi > 30) risk += 12;
      if (bp !== null && bp > 140) risk += 8;
      sleep.risk = Math.min(95, Math.max(5, risk));
      sleep.severity = risk >= 50 ? "high" : risk >= 25 ? "medium" : "low";
    }

    return risks;
  };

  // State for dynamically computed disease risks (from file parsing)
  const [dynamicDiseaseRisks, setDynamicDiseaseRisks] = useState(null);
  const [extractionInfo, setExtractionInfo] = useState(null); // {count, keys, source} for user feedback

  // Check backend on mount
  const navTimerRef = useRef(null);
  useEffect(() => {
    apiCall("/health").then(r => setBackendOnline(!!r));
    return () => { if (navTimerRef.current) clearTimeout(navTimerRef.current); };
  }, []);

  const navigate = (s) => { setAnimateIn(false); navTimerRef.current = setTimeout(() => { setScreen(s); setAnimateIn(true); }, 250); };
  const toggle = (k) => setExpandedSections(p => ({...p,[k]:!p[k]}));

  const handleFileSelect = (e) => {
    const f = e.target.files?.[0];
    if (f) {
      setUploadedFile({ name:f.name, size:(f.size/1024).toFixed(1)+" KB", type:f.type });
      setRealFile(f);
    }
  };

  const startAnalysis = async () => {
    setAnalyzing(true); setAnalysisProgress(0); setAnalysisComplete(false);

    // Progress animation
    let p = 0;
    let apiDone = false;
    const iv = setInterval(() => {
      p += Math.random() * 4 + 1.5;
      if (p >= 95 && !apiDone) p = 95; // hold at 95% until API responds
      setAnalysisProgress(Math.min(Math.round(p), apiDone ? 100 : 99));
    }, 200);

    // Try real API
    let latestApiResult = null;
    let fileParsedBio = null;
    if (uploadMode === "manual") {
      // ── Manual Entry: send biomarkers to /api/predict ──
      const biomarkers = {};
      Object.entries(manualBio).forEach(([k, v]) => {
        if (v !== "" && v !== undefined) {
          biomarkers[k] = k === "sex" ? v : parseFloat(v);
        }
      });

      // Also include wearable data if available
      const wearable = {};
      if (manualWearable) {
        Object.entries(manualWearable).forEach(([k, v]) => {
          if (v !== "" && v !== undefined) wearable[k] = parseFloat(v);
        });
      }

      if (backendOnline) {
        try {
          const res = await apiCall("/predict", "POST", {
            biomarkers,
            wearable: Object.keys(wearable).length > 0 ? wearable : null
          });
          if (res && res.success && res.data) {
            latestApiResult = res.data;
            setApiResult(res.data);
          }
        } catch (e) {
          console.warn("API predict failed, using local analysis:", e.message);
        }
      }
    } else if (uploadMode === "file" && realFile) {
      // ── File Upload ──
      if (backendOnline) {
        // Try backend API first
        try {
          const formData = new FormData();
          formData.append("file", realFile);
          const res = await fetch(`${API_BASE}/upload-report`, { method: "POST", body: formData });
          if (res.ok) {
            const data = await res.json();
            if (data.success && data.predictions) {
              latestApiResult = data.predictions;
              setApiResult(data.predictions);
            }
          }
        } catch (e) {
          console.warn("API upload failed, will parse file locally:", e.message);
        }
      }
      // If no API result, parse file client-side
      if (!latestApiResult) {
        try {
          const parsedBio = await parseFileForBiomarkers(realFile);
          const bioKeys = Object.keys(parsedBio).filter(k => k !== "sex" && k !== "age");
          console.log("=== FILE PARSING RESULT ===");
          console.log("Biomarkers found:", bioKeys.length, bioKeys);
          console.log("Values:", parsedBio);
          if (bioKeys.length > 0) {
            fileParsedBio = parsedBio;
            setExtractionInfo({ count: bioKeys.length, keys: bioKeys, source: "pdf", values: parsedBio });
          } else {
            console.warn("No biomarkers extracted from file — PDF may be a scanned image");
            setExtractionInfo({ count: 0, keys: [], source: "pdf", values: {} });
          }
        } catch (e) {
          console.error("Client-side file parsing failed:", e);
          setExtractionInfo({ count: 0, keys: [], source: "error", error: e.message });
        }
      }
    }

    // Compute dynamic health score from biomarkers
    if (uploadMode === "manual") {
      const score = computeHealthScore(manualBio);
      setHealthScore(score);
      // Also compute dynamic disease risks from manual entry
      const dynRisks = computeDiseaseRisks(manualBio);
      setDynamicDiseaseRisks(dynRisks);
      setExtractionInfo({ count: Object.keys(manualBio).filter(k => manualBio[k] !== "" && k !== "sex").length, keys: Object.keys(manualBio).filter(k => manualBio[k] !== ""), source: "manual" });
    } else {
      // For file upload, use API result or parsed file data
      if (latestApiResult && latestApiResult.overall_score) {
        setHealthScore(latestApiResult.overall_score);
        setDynamicDiseaseRisks(null); // API provides its own disease risks
        setExtractionInfo({ count: -1, source: "api" }); // API handled it
      } else if (fileParsedBio && Object.keys(fileParsedBio).length > 0) {
        // Compute from parsed file biomarkers
        const score = computeHealthScore(fileParsedBio);
        console.log("Computed health score from file:", score);
        setHealthScore(score > 0 ? score : 50);
        const dynRisks = computeDiseaseRisks(fileParsedBio);
        setDynamicDiseaseRisks(dynRisks);
      } else {
        // No data extracted from file — switch to manual entry instead of showing fake score
        console.warn("No biomarkers extracted from file — switching to manual entry");
        apiDone = true;
        clearInterval(iv);
        setAnalysisProgress(0);
        setAnalyzing(false);
        setUploadMode("manual");
        setExtractionInfo({ count: 0, source: "pdf_fallback" });
        alert("Could not extract data from your PDF (it may be a scanned image).\n\nPlease enter your biomarker values manually — the AI engine will compute your personalized health score.");
        return; // exit early, don't navigate to analysis
      }
    }

    // Complete the progress
    apiDone = true;
    clearInterval(iv);
    setAnalysisProgress(100);
    setTimeout(() => { setAnalyzing(false); setAnalysisComplete(true); navigate("analysis"); }, 600);
  };

  // ── HOME ──
  const HomeScreen = () => (
    <div style={{animation: animateIn ? "slideUp 0.6s ease" : "fadeIn 0.01s"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
        <div>
          <p style={{color:T.textDim,fontSize:13}}>Welcome back</p>
          <h1 style={{color:T.text,fontSize:22,fontWeight:800}}>{userName}</h1>
        </div>
        <div style={{display:"flex",gap:10}}>
          <div onClick={() => navigate("profile")} style={{width:40,height:40,borderRadius:12,background:T.glass,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",position:"relative"}}>
            <Bell size={18} color={T.textMuted}/>
            <div style={{position:"absolute",top:8,right:8,width:8,height:8,borderRadius:"50%",background:T.danger,border:`2px solid ${T.bg}`}}/>
          </div>
          <div onClick={() => navigate("profile")} style={{width:40,height:40,borderRadius:12,background:T.gradient1,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
            <User size={18} color="white"/>
          </div>
        </div>
      </div>

      {/* Backend Status */}
      {backendOnline !== null && (
        <GlassCard style={{marginBottom:8,padding:10,display:"flex",alignItems:"center",gap:10,
          background: backendOnline ? `${T.success}06` : T.glass,
          border:`1px solid ${backendOnline ? T.success : T.border}`}}>
          <div style={{width:8,height:8,borderRadius:"50%",background: backendOnline ? T.success : T.textDim,
            boxShadow: backendOnline ? `0 0 8px ${T.success}` : "none",animation: backendOnline ? "glow 2s ease-in-out infinite" : "none"}}/>
          <span style={{color: backendOnline ? T.success : T.textDim,fontSize:11,fontWeight:600}}>
            {backendOnline ? "AI Engine Online — Live ML Predictions Active" : "Using Local AI Analysis"}
          </span>
        </GlassCard>
      )}

      {/* Fitbit Connection */}
      <GlassCard style={{marginBottom:16,padding:14,display:"flex",alignItems:"center",gap:12,
        background: wearableConnected ? `${T.success}08` : `${T.warning}08`,
        border:`1px solid ${wearableConnected ? T.success : T.warning}20`}}>
        <Watch size={20} color={wearableConnected ? T.success : T.warning}/>
        <div style={{flex:1}}>
          <p style={{color:T.text,fontSize:13,fontWeight:600}}>Fitbit Sense 2</p>
          <p style={{color:T.textDim,fontSize:11}}>{wearableConnected ? "Connected \u2022 Syncing real-time" : "Disconnected"}</p>
        </div>
        <Badge status={wearableConnected ? "good" : "risk"}/>
      </GlassCard>

      {/* Overall Health Score */}
      <GlassCard hover3d style={{marginBottom:20,background:`linear-gradient(135deg,${T.bg3} 0%,rgba(124,58,237,0.12) 100%)`}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <p style={{color:T.textMuted,fontSize:13,marginBottom:8}}>Overall Health Score</p>
            <div style={{display:"flex",alignItems:"baseline",gap:8}}>
              <span style={{fontSize:48,fontWeight:800,color:T.text}}>{analysisComplete ? <AnimNum value={healthScore}/> : "--"}</span>
              <span style={{fontSize:14,color:T.textMuted}}>/100</span>
            </div>
            {analysisComplete ? <Badge status={healthScore >= 80 ? "good" : healthScore >= 50 ? "moderate" : "risk"} large/> : <p style={{color:T.textDim,fontSize:12,marginTop:4}}>Upload a report to begin</p>}
          </div>
          <ScoreRing score={analysisComplete ? healthScore : 0} size={100}/>
        </div>
      </GlassCard>

      {/* Live Wearable Vitals */}
      <SectionHeader icon={HeartPulse} title="Live Vitals" subtitle="From Fitbit Sense 2" color={T.success}/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:20}}>
        {[
          { icon:Heart, label:"Heart Rate", value:WEARABLE_DATA.heartRate.current, unit:"bpm", color:T.danger },
          { icon:Waves, label:"SpO2", value:WEARABLE_DATA.spo2.current, unit:"%", color:T.accent },
          { icon:Zap, label:"HRV", value:WEARABLE_DATA.hrv.current, unit:"ms", color:T.warning },
          { icon:Footprints, label:"Steps", value:WEARABLE_DATA.steps.current.toLocaleString(), unit:"", color:T.success },
          { icon:Moon, label:"Sleep", value:WEARABLE_DATA.sleep.total, unit:"hrs", color:T.primaryLight },
          { icon:Flame, label:"Calories", value:WEARABLE_DATA.calories.current.toLocaleString(), unit:"", color:"#f97316" },
        ].map(({ icon:Ic, label, value, unit, color }, i) => (
          <GlassCard key={i} style={{padding:14,textAlign:"center",animation:`slideUp 0.4s ease ${i*0.06}s both`}}>
            <Ic size={18} color={color} style={{marginBottom:6}}/>
            <p style={{color:T.text,fontSize:18,fontWeight:800}}>{value}<span style={{fontSize:10,color:T.textDim,marginLeft:2}}>{unit}</span></p>
            <p style={{color:T.textDim,fontSize:10,marginTop:2}}>{label}</p>
          </GlassCard>
        ))}
      </div>

      {/* Quick Actions */}
      <SectionHeader icon={Zap} title="Quick Actions"/>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20}}>
        {[
          { icon:Upload, label:"Upload Report", desc:"Scan & analyze", color:T.primary, action:() => { setAnalysisComplete(false); navigate("upload"); } },
          { icon:BarChart3, label:"AI Analysis", desc:"Disease predictions", color:T.accent, action:() => analysisComplete ? navigate("analysis") : navigate("upload"), disabled:!analysisComplete },
          { icon:Watch, label:"Wearable Data", desc:"Fitbit insights", color:T.success, action:() => navigate("wearable") },
          { icon:FileText, label:"History", desc:"Past reports", color:T.warning, action:() => analysisComplete ? navigate("analysis") : navigate("upload"), disabled:!analysisComplete },
        ].map(({ icon:Ic, label, desc, color, action, disabled }, i) => (
          <GlassCard key={i} hover3d onClick={action} style={{padding:16,cursor:"pointer",opacity: disabled ? 0.5 : 1,animation:`slideUp 0.4s ease ${i*0.08+0.2}s both`}}>
            <div style={{width:40,height:40,borderRadius:12,marginBottom:10,background:`${color}15`,display:"flex",alignItems:"center",justifyContent:"center"}}>
              <Ic size={20} color={color}/>
            </div>
            <p style={{color:T.text,fontSize:13,fontWeight:600}}>{label}</p>
            <p style={{color:T.textDim,fontSize:11,marginTop:2}}>{disabled ? "Upload a report first" : desc}</p>
          </GlassCard>
        ))}
      </div>

      {/* System Features from Paper */}
      <SectionHeader icon={Sparkles} title="System Architecture" subtitle="Multimodal AI Framework"/>
      {[
        { icon:Microscope, title:"Hybrid Ensemble AI", desc:"Random Forest + XGBoost + LSTM stacked model", color:T.primary, target:"analysis" },
        { icon:Brain, title:"SHAP Explainability", desc:"Transparent AI \u2014 see why each prediction was made", color:T.accent, target:"analysis" },
        { icon:Watch, title:"Wearable Integration", desc:"HRV, SpO2, sleep & activity from Fitbit", color:T.success, target:"wearable" },
        { icon:Shield, title:"NLP Report Parsing", desc:"Auto-extract data from any medical report", color:T.warning, target:"upload" },
      ].map(({ icon:Ic, title, desc, color, target }, i) => (
        <GlassCard key={i} onClick={() => navigate(target)} style={{marginBottom:10,padding:14,display:"flex",alignItems:"center",gap:14,cursor:"pointer",animation:`slideUp 0.4s ease ${i*0.08+0.5}s both`}}>
          <div style={{width:40,height:40,borderRadius:12,flexShrink:0,background:`${color}15`,display:"flex",alignItems:"center",justifyContent:"center"}}>
            <Ic size={18} color={color}/>
          </div>
          <div style={{flex:1}}>
            <p style={{color:T.text,fontSize:13,fontWeight:600}}>{title}</p>
            <p style={{color:T.textDim,fontSize:11,marginTop:2}}>{desc}</p>
          </div>
          <ChevronRight size={16} color={T.textDim}/>
        </GlassCard>
      ))}
    </div>
  );

  // ── UPLOAD — Choice Screen ──
  const UploadScreen = () => {
    // Analysis progress component (shared by both modes)
    const AnalysisProgress = (
      <GlassCard style={{marginBottom:20,animation:"scaleIn 0.4s ease"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
          <Loader2 size={18} color={T.primaryLight} style={{animation:"spin 1s linear infinite"}}/>
          <span style={{color:T.text,fontSize:14,fontWeight:600}}>AI Analyzing{uploadMode === "file" ? " Report" : " Data"}...</span>
          <span style={{marginLeft:"auto",color:T.primaryLight,fontSize:13,fontWeight:700}}>{analysisProgress}%</span>
        </div>
        <div style={{background:T.glass,borderRadius:8,height:6,overflow:"hidden",marginBottom:14}}>
          <div style={{height:"100%",borderRadius:8,background:T.gradient1,width:`${analysisProgress}%`,transition:"width 0.3s ease",boxShadow:`0 0 12px ${T.primaryGlow}`}}/>
        </div>
        {[
          { label: uploadMode === "file" ? "NLP text extraction & OCR" : "Validating input biomarkers", done:analysisProgress > 15 },
          { label:"Biomarker identification & normalization", done:analysisProgress > 30 },
          { label:"Wearable data correlation (PCA, Pearson)", done:analysisProgress > 45 },
          { label:"Running RF + XGBoost + LSTM ensemble", done:analysisProgress > 60 },
          { label:"SHAP explainability analysis", done:analysisProgress > 75 },
          { label:"Generating risk scores & recommendations", done:analysisProgress >= 100 },
        ].map(({ label, done }, i) => (
          <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
            {done ? <CheckCircle size={14} color={T.success}/> : <div style={{width:14,height:14,borderRadius:"50%",border:`2px solid ${T.textDim}`}}/>}
            <span style={{color: done ? T.text : T.textDim, fontSize:12}}>{label}</span>
          </div>
        ))}
      </GlassCard>
    );

    // Helper to render a BioField with current state (called as function, not component)
    const bf = (k, label, unit, placeholder) => (
      <BioField key={k} k={k} label={label} unit={unit} placeholder={placeholder}
        value={manualBio[k]} onValueChange={(key, val) => { setManualBio(p => ({...p,[key]:val})); setAnalysisComplete(false); }} />
    );

    // ── CHOICE VIEW (no mode selected) ──
    if (!uploadMode) return (
      <div style={{animation: animateIn ? "slideUp 0.6s ease" : "fadeIn 0.01s"}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:24}}>
          <div onClick={() => navigate("home")} style={{width:38,height:38,borderRadius:12,background:T.glass,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
            <ArrowLeft size={18} color={T.text}/>
          </div>
          <div>
            <h2 style={{color:T.text,fontSize:20,fontWeight:800}}>Health Analysis</h2>
            <p style={{color:T.textDim,fontSize:12}}>Choose how to input your medical data</p>
          </div>
        </div>

        <GlassCard hover3d onClick={() => setUploadMode("file")} style={{
          marginBottom:16,padding:28,cursor:"pointer",textAlign:"center",
          border:`1.5px solid ${T.primary}20`,transition:"all 0.3s ease",
          animation:"slideUp 0.4s ease both"
        }}>
          <div style={{width:70,height:70,borderRadius:20,margin:"0 auto 16px",
            background:`${T.primary}12`,display:"flex",alignItems:"center",justifyContent:"center",
            boxShadow:`0 8px 30px ${T.primaryGlow}`,animation:"float 3s ease-in-out infinite"}}>
            <Upload size={30} color={T.primaryLight}/>
          </div>
          <h3 style={{color:T.text,fontSize:18,fontWeight:800,marginBottom:6}}>Upload Report</h3>
          <p style={{color:T.textDim,fontSize:12,lineHeight:1.6,marginBottom:12}}>Upload your medical lab report file and our AI will automatically extract all biomarkers</p>
          <div style={{display:"flex",flexWrap:"wrap",gap:4,justifyContent:"center"}}>
            {["PDF","DOCX","JPG","PNG","XLSX","CSV","DICOM"].map(f => (
              <span key={f} style={{padding:"3px 8px",borderRadius:6,fontSize:9,fontWeight:600,background:T.glass2,color:T.textMuted}}>{f}</span>
            ))}
          </div>
        </GlassCard>

        <GlassCard hover3d onClick={() => setUploadMode("manual")} style={{
          marginBottom:16,padding:28,cursor:"pointer",textAlign:"center",
          border:`1.5px solid ${T.accent}20`,transition:"all 0.3s ease",
          animation:"slideUp 0.4s ease 0.1s both"
        }}>
          <div style={{width:70,height:70,borderRadius:20,margin:"0 auto 16px",
            background:`${T.accent}12`,display:"flex",alignItems:"center",justifyContent:"center",
            boxShadow:`0 8px 30px ${T.accentGlow}`,animation:"float 3s ease-in-out 1s infinite"}}>
            <ClipboardList size={30} color={T.accent}/>
          </div>
          <h3 style={{color:T.text,fontSize:18,fontWeight:800,marginBottom:6}}>Manual Entry</h3>
          <p style={{color:T.textDim,fontSize:12,lineHeight:1.6,marginBottom:12}}>Enter your biomarker values manually — organized by category so you can fill in what you have</p>
          <div style={{display:"flex",flexWrap:"wrap",gap:4,justifyContent:"center"}}>
            {["Diabetes","Lipid","Liver","Kidney","Thyroid","CBC","Differential","Vitamins"].map(f => (
              <span key={f} style={{padding:"3px 8px",borderRadius:6,fontSize:9,fontWeight:600,background:`${T.accent}15`,color:T.accent}}>{f}</span>
            ))}
          </div>
        </GlassCard>

        {analysisComplete && (
          <Btn onClick={() => navigate("analysis")} style={{animation:"successPop 0.5s ease",marginTop:8}}>
            <BarChart3 size={16}/>View Previous Analysis
          </Btn>
        )}
      </div>
    );

    // ── FILE UPLOAD VIEW ──
    if (uploadMode === "file") return (
      <div style={{animation:"slideUp 0.5s ease"}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:24}}>
          <div onClick={() => { if (!analyzing) setUploadMode(null); }} style={{width:38,height:38,borderRadius:12,background:T.glass,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
            <ArrowLeft size={18} color={T.text}/>
          </div>
          <div>
            <h2 style={{color:T.text,fontSize:20,fontWeight:800}}>Upload Medical Report</h2>
            <p style={{color:T.textDim,fontSize:12}}>AI will extract biomarkers automatically</p>
          </div>
        </div>

        <GlassCard hover3d style={{marginBottom:20,textAlign:"center",padding:36,
          border:`2px dashed ${uploadedFile ? T.success : T.primary}40`,
          background: uploadedFile ? `${T.success}08` : T.glass, cursor:"pointer"
        }} onClick={() => !analyzing && fileRef.current?.click()}>
          <input ref={fileRef} type="file" onChange={handleFileSelect} style={{display:"none"}}
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.bmp,.tiff,.xls,.xlsx,.csv,.txt,.rtf,.dicom,.hl7"/>
          {!uploadedFile ? (
            <>
              <div style={{width:70,height:70,borderRadius:"50%",margin:"0 auto 16px",background:`${T.primary}15`,display:"flex",alignItems:"center",justifyContent:"center",animation:"float 3s ease-in-out infinite"}}>
                <Upload size={28} color={T.primaryLight}/>
              </div>
              <h3 style={{color:T.text,fontSize:17,fontWeight:700,marginBottom:6}}>Tap to Upload Report</h3>
              <p style={{color:T.textDim,fontSize:12,lineHeight:1.6}}>Supports PDF, DOCX, Images, DICOM, Excel, CSV & more</p>
            </>
          ) : (
            <>
              <div style={{width:56,height:56,borderRadius:16,margin:"0 auto 12px",background:`${T.success}15`,display:"flex",alignItems:"center",justifyContent:"center",animation:"successPop 0.5s ease"}}>
                <CheckCircle size={24} color={T.success}/>
              </div>
              <h3 style={{color:T.text,fontSize:15,fontWeight:700}}>{uploadedFile.name}</h3>
              <p style={{color:T.textDim,fontSize:12,marginTop:4}}>{uploadedFile.size}</p>
              {!analyzing && <p style={{color:T.primaryLight,fontSize:11,marginTop:8,cursor:"pointer"}} onClick={e => { e.stopPropagation(); setUploadedFile(null); }}>Change file</p>}
            </>
          )}
        </GlassCard>

        <GlassCard style={{marginBottom:20,padding:16}}>
          <h4 style={{color:T.text,fontSize:13,fontWeight:700,marginBottom:12}}>Supported Formats</h4>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {["PDF","DOCX","JPG","PNG","DICOM","XLSX","CSV","TIFF","HL7","TXT","RTF","BMP"].map(f => (
              <span key={f} style={{padding:"4px 10px",borderRadius:8,fontSize:10,fontWeight:600,background:T.glass2,color:T.textMuted,border:`1px solid ${T.border}`}}>{f}</span>
            ))}
          </div>
        </GlassCard>

        {analyzing && AnalysisProgress}

        {uploadedFile && !analyzing && !analysisComplete && (
          <Btn onClick={startAnalysis} style={{animation:"slideUp 0.4s ease"}}><Sparkles size={16}/>Analyze with AI Engine</Btn>
        )}
        {analysisComplete && (
          <Btn onClick={() => navigate("analysis")} style={{animation:"successPop 0.5s ease"}}><BarChart3 size={16}/>View Full Analysis</Btn>
        )}
      </div>
    );

    // ── MANUAL ENTRY VIEW ──
    const filledCount = Object.values(manualBio).filter(v => v !== "").length;
    return (
      <div style={{animation:"slideUp 0.5s ease"}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
          <div onClick={() => { if (!analyzing) setUploadMode(null); }} style={{width:38,height:38,borderRadius:12,background:T.glass,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
            <ArrowLeft size={18} color={T.text}/>
          </div>
          <div style={{flex:1}}>
            <h2 style={{color:T.text,fontSize:20,fontWeight:800}}>Manual Data Entry</h2>
            <p style={{color:T.textDim,fontSize:12}}>Fill in available values — skip what you don't have</p>
          </div>
          <div style={{padding:"4px 10px",borderRadius:8,background:`${T.accent}15`}}>
            <span style={{color:T.accent,fontSize:11,fontWeight:700}}>{filledCount}/{Object.keys(manualBio).length}</span>
          </div>
        </div>

        {/* Basic Info */}
        <BioPanel id="basic" icon={User} title="Basic Information" color={T.primaryLight} expandedPanel={expandedPanel} setExpandedPanel={setExpandedPanel}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {bf("age", "Age", "years", "32")}
            <div>
              <span style={{fontSize:9,color:T.textDim,fontWeight:600,textTransform:"uppercase",letterSpacing:0.5,marginBottom:4,display:"block"}}>SEX</span>
              <div style={{display:"flex",gap:6}}>
                {["M","F"].map(s => (
                  <div key={s} onClick={() => setManualBio(p => ({...p,sex:s}))}
                    style={{flex:1,padding:"10px 0",borderRadius:10,textAlign:"center",cursor:"pointer",
                      background: manualBio.sex === s ? `${T.primary}20` : T.glass,
                      border:`1.5px solid ${manualBio.sex === s ? T.primary : T.border}`,
                      color: manualBio.sex === s ? T.primaryLight : T.textDim,fontSize:13,fontWeight:700,
                      transition:"all 0.3s ease"
                    }}>{s === "M" ? "Male" : "Female"}</div>
                ))}
              </div>
            </div>
            {bf("blood_pressure", "Blood Pressure", "mmHg", "120")}
            {bf("bmi", "BMI", "kg/m²", "25")}
          </div>
        </BioPanel>

        {/* Diabetes Panel */}
        <BioPanel id="diabetes" icon={Droplets} title="Diabetes Panel" color={T.warning} expandedPanel={expandedPanel} setExpandedPanel={setExpandedPanel}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {bf("fasting_glucose", "Fasting Glucose", "mg/dL", "100")}
            {bf("hba1c", "HbA1c", "%", "5.7")}
            {bf("insulin", "Insulin", "μIU/mL", "15")}
          </div>
        </BioPanel>

        {/* Lipid Panel */}
        <BioPanel id="lipid" icon={Heart} title="Lipid Panel" color={T.danger} expandedPanel={expandedPanel} setExpandedPanel={setExpandedPanel}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {bf("total_cholesterol", "Total Cholesterol", "mg/dL", "200")}
            {bf("hdl", "HDL", "mg/dL", "50")}
            {bf("ldl", "LDL", "mg/dL", "100")}
            {bf("triglycerides", "Triglycerides", "mg/dL", "150")}
          </div>
        </BioPanel>

        {/* Liver Panel */}
        <BioPanel id="liver" icon={Activity} title="Liver Function" color={T.success} expandedPanel={expandedPanel} setExpandedPanel={setExpandedPanel}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {bf("alt", "ALT (SGPT)", "U/L", "25")}
            {bf("ast", "AST (SGOT)", "U/L", "22")}
            {bf("total_bilirubin", "Bilirubin", "mg/dL", "0.8")}
            {bf("albumin", "Albumin", "g/dL", "4.0")}
          </div>
        </BioPanel>

        {/* Kidney Panel */}
        <BioPanel id="kidney" icon={Zap} title="Kidney Function" color={T.accent} expandedPanel={expandedPanel} setExpandedPanel={setExpandedPanel}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {bf("serum_creatinine", "Creatinine", "mg/dL", "1.0")}
            {bf("blood_urea", "Blood Urea", "mg/dL", "18")}
            {bf("sodium", "Sodium", "mEq/L", "140")}
            {bf("potassium", "Potassium", "mEq/L", "4.5")}
          </div>
        </BioPanel>

        {/* Thyroid Panel */}
        <BioPanel id="thyroid" icon={Brain} title="Thyroid Panel" color="#ec4899" expandedPanel={expandedPanel} setExpandedPanel={setExpandedPanel}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {bf("tsh", "TSH", "mIU/L", "2.5")}
            {bf("t3", "T3", "ng/dL", "1.8")}
            {bf("t4", "T4", "μg/dL", "8.0")}
          </div>
        </BioPanel>

        {/* CBC Panel */}
        <BioPanel id="cbc" icon={Microscope} title="Complete Blood Count (CBC)" color={T.primaryLight} expandedPanel={expandedPanel} setExpandedPanel={setExpandedPanel}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {bf("hemoglobin", "Hemoglobin", "g/dL", "14.0")}
            {bf("rbc", "RBC", "M/μL", "4.9")}
            {bf("wbc", "WBC", "/μL", "7500")}
            {bf("platelets", "Platelets", "K/μL", "250")}
            {bf("hematocrit", "Hematocrit", "%", "42")}
            {bf("mcv", "MCV", "fL", "87")}
            {bf("mch", "MCH", "pg", "29")}
            {bf("mchc", "MCHC", "g/dL", "34")}
            {bf("rdw", "RDW", "%", "13")}
          </div>
        </BioPanel>

        {/* Differential Count */}
        <BioPanel id="diff" icon={Droplets} title="Differential Count" color="#f97316" expandedPanel={expandedPanel} setExpandedPanel={setExpandedPanel}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {bf("neutrophils", "Neutrophils", "%", "60")}
            {bf("lymphocytes", "Lymphocytes", "%", "30")}
            {bf("monocytes", "Monocytes", "%", "6")}
            {bf("eosinophils", "Eosinophils", "%", "2")}
          </div>
        </BioPanel>

        {/* Vitamins & Minerals */}
        <BioPanel id="vitamins" icon={Pill} title="Vitamins & Minerals" color={T.success} expandedPanel={expandedPanel} setExpandedPanel={setExpandedPanel}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {bf("vitamin_d", "Vitamin D", "ng/mL", "30")}
            {bf("b12", "Vitamin B12", "pg/mL", "400")}
            {bf("iron", "Iron", "μg/dL", "85")}
          </div>
        </BioPanel>

        {analyzing && AnalysisProgress}

        {!analyzing && !analysisComplete && (
          <Btn onClick={startAnalysis} disabled={filledCount < 3}
            style={{animation:"slideUp 0.4s ease",marginTop:8,opacity: filledCount < 3 ? 0.5 : 1}}>
            <Sparkles size={16}/>Analyze with AI Engine {filledCount >= 3 && `(${filledCount} values)`}
          </Btn>
        )}
        {!analyzing && filledCount < 3 && (
          <p style={{color:T.textDim,fontSize:11,textAlign:"center",marginTop:8}}>Enter at least 3 values to run analysis</p>
        )}
        {analysisComplete && (
          <Btn onClick={() => navigate("analysis")} style={{animation:"successPop 0.5s ease",marginTop:8}}><BarChart3 size={16}/>View Full Analysis</Btn>
        )}
      </div>
    );
  };

  // ── WEARABLE DATA SCREEN ──
  const WearableScreen = () => (
    <div style={{animation: animateIn ? "slideUp 0.6s ease" : "fadeIn 0.01s"}}>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:24}}>
        <div onClick={() => navigate("home")} style={{width:38,height:38,borderRadius:12,background:T.glass,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
          <ArrowLeft size={18} color={T.text}/>
        </div>
        <div>
          <h2 style={{color:T.text,fontSize:20,fontWeight:800}}>Wearable Data</h2>
          <p style={{color:T.textDim,fontSize:12}}>Fitbit Sense 2 \u2022 Last sync: {new Date().toLocaleTimeString("en-US", {hour:"numeric",minute:"2-digit"})}</p>
        </div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20}}>
        {[
          { icon:Heart, label:"Heart Rate", val:`${WEARABLE_DATA.heartRate.current}`, unit:"bpm", sub:`Range: ${WEARABLE_DATA.heartRate.min}-${WEARABLE_DATA.heartRate.max}`, color:T.danger },
          { icon:Waves, label:"SpO2", val:`${WEARABLE_DATA.spo2.current}`, unit:"%", sub:"Blood oxygen", color:T.accent },
          { icon:Zap, label:"HRV", val:`${WEARABLE_DATA.hrv.current}`, unit:"ms", sub:"Heart rate variability", color:T.warning, status:"moderate" },
          { icon:Thermometer, label:"Skin Temp", val:`${WEARABLE_DATA.skinTemp.current}`, unit:"\u00b0C", sub:"Surface temperature", color:"#f97316" },
          { icon:Wind, label:"Resp Rate", val:`${WEARABLE_DATA.respRate.current}`, unit:"br/min", sub:"Breathing rate", color:T.primaryLight },
          { icon:Brain, label:"Stress", val:`${WEARABLE_DATA.stress.current}`, unit:"/100", sub:"Stress level", color:T.danger, status:"moderate" },
        ].map(({ icon:Ic, label, val, unit, sub, color, status }, i) => (
          <GlassCard key={i} hover3d style={{padding:16,animation:`slideUp 0.4s ease ${i*0.06}s both`}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
              <Ic size={18} color={color}/> {status && <Badge status={status}/>}
            </div>
            <p style={{color:T.text,fontSize:26,fontWeight:800}}>{val}<span style={{fontSize:11,color:T.textDim,marginLeft:3}}>{unit}</span></p>
            <p style={{color:T.textDim,fontSize:11,marginTop:4}}>{label}</p>
          </GlassCard>
        ))}
      </div>

      {/* Sleep */}
      <GlassCard style={{marginBottom:20}}>
        <SectionHeader icon={Moon} title="Sleep Analysis" subtitle={`Total: ${WEARABLE_DATA.sleep.total} hrs \u2022 Score: ${WEARABLE_DATA.sleep.score}/100`} color={T.primaryLight}/>
        <div style={{display:"flex",gap:8,marginBottom:12}}>
          {[
            { label:"Deep", val:WEARABLE_DATA.sleep.deep, color:T.primary },
            { label:"Light", val:WEARABLE_DATA.sleep.light, color:T.accent },
            { label:"REM", val:WEARABLE_DATA.sleep.rem, color:T.success },
          ].map(({ label, val, color }) => (
            <div key={label} style={{flex:1,textAlign:"center",padding:10,borderRadius:12,background:`${color}10`}}>
              <p style={{color,fontSize:18,fontWeight:800}}>{val}<span style={{fontSize:10}}>h</span></p>
              <p style={{color:T.textDim,fontSize:10,marginTop:2}}>{label}</p>
            </div>
          ))}
        </div>
        <div style={{height:8,borderRadius:4,display:"flex",overflow:"hidden",gap:2}}>
          <div style={{width:`${(WEARABLE_DATA.sleep.deep/WEARABLE_DATA.sleep.total)*100}%`,background:T.primary,borderRadius:4}}/>
          <div style={{width:`${(WEARABLE_DATA.sleep.light/WEARABLE_DATA.sleep.total)*100}%`,background:T.accent,borderRadius:4}}/>
          <div style={{width:`${(WEARABLE_DATA.sleep.rem/WEARABLE_DATA.sleep.total)*100}%`,background:T.success,borderRadius:4}}/>
        </div>
      </GlassCard>

      {/* Weekly Charts */}
      <GlassCard style={{marginBottom:20}}>
        <SectionHeader icon={TrendingUp} title="7-Day Heart Rate" color={T.danger}/>
        <div style={{height:200}}>
          <ResponsiveContainer>
            <AreaChart data={WEARABLE_DATA.daily}>
              <defs>
                <linearGradient id="gHR" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={T.danger} stopOpacity={0.3}/><stop offset="100%" stopColor={T.danger} stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid stroke={T.border} strokeDasharray="3 3"/>
              <XAxis dataKey="day" tick={{fill:T.textDim,fontSize:11}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:T.textDim,fontSize:10}} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{background:T.bg3,border:`1px solid ${T.border}`,borderRadius:12,color:T.text,fontSize:12}}/>
              <Area type="monotone" dataKey="hr" stroke={T.danger} fill="url(#gHR)" strokeWidth={2} name="Heart Rate"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      <GlassCard style={{marginBottom:20}}>
        <SectionHeader icon={Footprints} title="Daily Steps" color={T.success}/>
        <div style={{height:180}}>
          <ResponsiveContainer>
            <BarChart data={WEARABLE_DATA.daily}>
              <CartesianGrid stroke={T.border} strokeDasharray="3 3" vertical={false}/>
              <XAxis dataKey="day" tick={{fill:T.textDim,fontSize:11}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:T.textDim,fontSize:10}} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{background:T.bg3,border:`1px solid ${T.border}`,borderRadius:12,color:T.text,fontSize:12}}/>
              <Bar dataKey="steps" radius={[6,6,0,0]} barSize={28}>
                {WEARABLE_DATA.daily.map((e,i) => <Cell key={i} fill={e.steps >= 10000 ? T.success : e.steps >= 7000 ? T.warning : T.danger}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Manual Wearable Data Entry */}
      <GlassCard style={{marginBottom:20,background:`linear-gradient(135deg,${T.bg3} 0%,rgba(6,182,212,0.08) 100%)`}}>
        <SectionHeader icon={Settings} title="Manual Data Entry" subtitle="Enter vitals manually" color={T.accent}/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {[
            { key:"heart_rate", label:"Heart Rate", placeholder:"72", unit:"bpm" },
            { key:"spo2", label:"SpO2", placeholder:"97", unit:"%" },
            { key:"hrv", label:"HRV", placeholder:"42", unit:"ms" },
            { key:"steps", label:"Steps", placeholder:"6842", unit:"steps" },
            { key:"sleep_hours", label:"Sleep Total", placeholder:"6.5", unit:"hrs" },
            { key:"sleep_deep", label:"Deep Sleep", placeholder:"1.5", unit:"hrs" },
            { key:"sleep_light", label:"Light Sleep", placeholder:"3.2", unit:"hrs" },
            { key:"sleep_rem", label:"REM Sleep", placeholder:"1.8", unit:"hrs" },
            { key:"calories", label:"Calories", placeholder:"1847", unit:"kcal" },
            { key:"stress", label:"Stress", placeholder:"45", unit:"/100" },
            { key:"skin_temp", label:"Skin Temp", placeholder:"33.2", unit:"°C" },
            { key:"resp_rate", label:"Resp Rate", placeholder:"16", unit:"br/min" },
          ].map(({ key, label, placeholder, unit }) => (
            <div key={key} style={{position:"relative"}}>
              <input
                type="text" inputMode="decimal"
                placeholder={placeholder}
                value={manualWearable[key]}
                onChange={e => {
                  const val = e.target.value;
                  if (val === "" || /^[0-9]*\.?[0-9]*$/.test(val)) {
                    setManualWearable(p => ({...p, [key]: val}));
                  }
                }}
                style={{
                  width:"100%",padding:"10px 12px",background:T.glass,border:`1px solid ${T.border}`,
                  borderRadius:10,color:T.text,fontSize:13,fontFamily:"inherit",outline:"none",
                  boxSizing:"border-box"
                }}
              />
              <span style={{position:"absolute",top:4,right:8,fontSize:9,color:T.textDim}}>{label} ({unit})</span>
            </div>
          ))}
        </div>
        <Btn small onClick={() => {
          const filled = Object.entries(manualWearable).filter(([,v]) => v !== "");
          if (filled.length > 0) {
            // Send to API if available
            if (backendOnline) {
              const data = {};
              filled.forEach(([k,v]) => { data[k] = parseFloat(v); });
              apiCall("/wearable", "POST", data);
            }
            setWearableSaved(true);
            setTimeout(() => setWearableSaved(false), 2000);
          }
        }} style={{marginTop:12,background:T.gradient1}}>
          {wearableSaved ? <><CheckCircle size={14}/> Saved!</> : <><Zap size={14}/> Save Vitals</>}
        </Btn>
      </GlassCard>

      {/* CSV Upload */}
      <GlassCard style={{marginBottom:20}}>
        <SectionHeader icon={FileUp} title="Upload Wearable Data" subtitle="CSV or JSON file" color={T.warning}/>
        <input ref={wearableCsvRef} type="file" accept=".csv,.json" style={{display:"none"}}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (backendOnline) {
              const formData = new FormData();
              formData.append("file", f);
              try {
                const res = await fetch(`${API_BASE}/wearable/csv`, { method:"POST", body: formData });
                if (res.ok) { const data = await res.json(); setWearableCsvData(data); }
              } catch (err) { console.warn("CSV upload failed:", err); }
            } else {
              // Parse locally
              const text = await f.text();
              const lines = text.trim().split("\n");
              const headers = lines[0].split(",");
              const records = lines.slice(1).map(line => {
                const vals = line.split(",");
                const obj = {};
                headers.forEach((h, i) => { obj[h.trim()] = isNaN(vals[i]) ? vals[i] : parseFloat(vals[i]); });
                return obj;
              });
              setWearableCsvData({ success: true, records: records.length, columns: headers, data: records.slice(-7) });
            }
          }}
        />
        <div onClick={() => wearableCsvRef.current?.click()}
          style={{padding:20,borderRadius:14,border:`2px dashed ${T.warning}30`,textAlign:"center",cursor:"pointer",background:T.glass}}>
          <FileUp size={24} color={T.warning} style={{margin:"0 auto 8px",display:"block"}}/>
          <p style={{color:T.text,fontSize:13,fontWeight:600}}>Tap to upload CSV/JSON</p>
          <p style={{color:T.textDim,fontSize:11,marginTop:4}}>Export from Fitbit app or use sample_wearable.csv</p>
        </div>
        {wearableCsvData && (
          <div style={{marginTop:12,padding:12,borderRadius:10,background:T.glass,animation:"scaleIn 0.3s ease"}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
              <CheckCircle size={14} color={T.success}/>
              <span style={{color:T.success,fontSize:12,fontWeight:600}}>{wearableCsvData.records} records loaded</span>
            </div>
            {wearableCsvData.data && wearableCsvData.data.slice(-3).map((row, i) => (
              <div key={i} style={{display:"flex",gap:8,marginBottom:4,flexWrap:"wrap"}}>
                {Object.entries(row).slice(0, 5).map(([k, v]) => (
                  <span key={k} style={{fontSize:10,color:T.textMuted,padding:"2px 6px",borderRadius:4,background:T.glass2}}>
                    {k}: {typeof v === "number" ? v.toFixed(1) : v}
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}
      </GlassCard>
      {backendOnline !== null && (
        <div style={{padding:10,borderRadius:10,background: backendOnline ? `${T.success}10` : T.glass,
          border:`1px solid ${backendOnline ? T.success : T.border}`,marginBottom:20,display:"flex",alignItems:"center",gap:8}}>
          <div style={{width:8,height:8,borderRadius:"50%",background: backendOnline ? T.success : T.textDim}}/>
          <span style={{color: backendOnline ? T.success : T.textDim,fontSize:11,fontWeight:600}}>
            {backendOnline ? "Server Connected — real-time sync active" : "Using local data mode"}
          </span>
        </div>
      )}
    </div>
  );

  // ── ANALYSIS SCREEN ──
  const analysisData = apiResult || null; // Use API data if available
  // Use dynamic disease risks: API > locally computed > static fallback
  const displayDiseaseRisks = (analysisData && analysisData.disease_risks && Array.isArray(analysisData.disease_risks))
    ? analysisData.disease_risks : (dynamicDiseaseRisks || DISEASE_RISKS);
  const displayBiochemData = (analysisData && analysisData.biomarkers && Array.isArray(analysisData.biomarkers))
    ? analysisData.biomarkers : BIOCHEMICAL_DATA;
  const displayRecommendations = (analysisData && analysisData.recommendations && Array.isArray(analysisData.recommendations))
    ? analysisData.recommendations : RECOMMENDATIONS;
  const AnalysisScreen = () => (
    <div style={{animation: animateIn ? "slideUp 0.6s ease" : "fadeIn 0.01s"}}>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
        <div onClick={() => navigate("home")} style={{width:38,height:38,borderRadius:12,background:T.glass,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
          <ArrowLeft size={18} color={T.text}/>
        </div>
        <div style={{flex:1}}>
          <h2 style={{color:T.text,fontSize:20,fontWeight:800}}>AI Analysis Report</h2>
          <p style={{color:T.textDim,fontSize:11}}>
            {analysisData ? "Live Ensemble" : "Ensemble Model"} {"\u2022"} SHAP Verified {"\u2022"} {new Date().toLocaleDateString("en-US", {month:"short",day:"numeric",year:"numeric"})}
          </p>
        </div>
        <Badge status={healthScore >= 80 ? "good" : healthScore >= 50 ? "moderate" : "risk"} large/>
      </div>
      {/* Data source indicator */}
      <div style={{marginBottom:12,padding:8,borderRadius:8,display:"flex",alignItems:"center",gap:8,
        background: analysisData ? `${T.success}08` : dynamicDiseaseRisks ? `${T.accent}08` : `${T.warning}08`,
        border:`1px solid ${analysisData ? T.success : dynamicDiseaseRisks ? T.accent : T.warning}15`}}>
        <Sparkles size={12} color={analysisData ? T.success : dynamicDiseaseRisks ? T.accent : T.warning}/>
        <span style={{fontSize:10,color: analysisData ? T.success : dynamicDiseaseRisks ? T.accent : T.warning,fontWeight:600}}>
          {analysisData ? "Results from FastAPI backend — RF + XGBoost + LSTM real predictions"
           : dynamicDiseaseRisks ? `Analysed from your report — ${extractionInfo?.count || 0} biomarkers extracted`
           : "Could not extract data from PDF (scanned image?) — use Manual Entry for accurate results"}
        </span>
      </div>
      {/* Show extraction details when biomarkers were found from file */}
      {extractionInfo && extractionInfo.count > 0 && extractionInfo.source === "pdf" && (
        <div style={{marginBottom:12,padding:10,borderRadius:8,background:T.glass,border:`1px solid ${T.border}`}}>
          <p style={{fontSize:10,color:T.accent,fontWeight:700,marginBottom:6}}>EXTRACTED FROM YOUR REPORT:</p>
          <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
            {extractionInfo.keys.map(k => (
              <span key={k} style={{fontSize:9,padding:"2px 6px",borderRadius:4,background:`${T.accent}15`,color:T.accent,border:`1px solid ${T.accent}30`}}>
                {k.replace(/_/g," ")}: {extractionInfo.values[k]}
              </span>
            ))}
          </div>
        </div>
      )}
      {/* Warning when no biomarkers could be extracted */}
      {extractionInfo && extractionInfo.count === 0 && uploadMode === "file" && (
        <div onClick={() => { setAnalysisComplete(false); navigate("upload"); setUploadMode("manual"); }} style={{marginBottom:12,padding:10,borderRadius:8,background:`${T.warning}10`,border:`1px solid ${T.warning}25`,cursor:"pointer"}}>
          <p style={{fontSize:11,color:T.warning,fontWeight:600}}>{"⚠"} Your PDF appears to be a scanned image</p>
          <p style={{fontSize:10,color:T.textMuted,marginTop:4}}>We couldn't read text from this PDF. Tap here to switch to <strong style={{color:T.accent}}>Manual Entry</strong> and enter your values for accurate, personalised results.</p>
        </div>
      )}

      {/* Score */}
      <GlassCard hover3d style={{marginBottom:18,textAlign:"center",background:`linear-gradient(135deg,${T.bg3} 0%,rgba(245,158,11,0.1) 100%)`}}>
        <p style={{color:T.textMuted,fontSize:13,marginBottom:10}}>Multimodal Health Score</p>
        <ScoreRing score={healthScore} size={130}/>
        <p style={{color:T.textDim,fontSize:12,marginTop:8}}>Biochemical + Wearable Data Combined</p>
      </GlassCard>

      {/* Disease Risk Predictions */}
      <SectionHeader icon={AlertTriangle} title="Disease Risk Predictions" subtitle="9-Disease Rule-Weighted + ML Ensemble" color={T.warning}/>
      {displayDiseaseRisks.map((d, i) => (
        <GlassCard key={i} style={{
          marginBottom:12, padding:16, cursor:"pointer",
          border:`1px solid ${d.severity === "high" ? T.danger : d.severity === "medium" ? T.warning : T.success}15`,
          animation:`slideUp 0.4s ease ${i*0.08}s both`
        }} onClick={() => setExpandedDisease(expandedDisease === i ? null : i)}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                <span style={{color:T.text,fontSize:14,fontWeight:700}}>{d.disease}</span>
                <Badge status={d.severity}/>
              </div>
              <p style={{color:T.textDim,fontSize:11}}>Model: {d.model} \u2022 Confidence: {d.confidence}%</p>
            </div>
            <div style={{textAlign:"right"}}>
              <p style={{fontSize:28,fontWeight:800,color: d.risk >= 60 ? T.danger : d.risk >= 40 ? T.warning : T.success}}>{d.risk}%</p>
              <div style={{display:"flex",alignItems:"center",gap:4,justifyContent:"flex-end"}}>
                {d.trend === "increasing" ? <TrendingUp size={12} color={T.danger}/> : d.trend === "stable" ? <Activity size={12} color={T.accent}/> : <TrendingDown size={12} color={T.success}/>}
                <span style={{fontSize:10,color: d.trend === "increasing" ? T.danger : d.trend === "stable" ? T.accent : T.success}}>{d.trend}</span>
              </div>
            </div>
          </div>
          <div style={{height:4,borderRadius:2,background:T.glass}}>
            <div style={{height:"100%",borderRadius:2,width:`${d.risk}%`,background: d.risk >= 60 ? T.danger : d.risk >= 40 ? T.warning : T.success, transition:"width 1s ease"}}/>
          </div>

          {expandedDisease === i && (
            <div style={{marginTop:14,paddingTop:14,borderTop:`1px solid ${T.border}`,animation:"fadeIn 0.3s ease"}}>
              <p style={{color:T.textMuted,fontSize:12,fontWeight:600,marginBottom:8}}>Contributing Factors:</p>
              {(d.factors || []).map((f,fi) => (
                <div key={fi} style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                  <ChevronRight size={12} color={T.warning}/>
                  <span style={{color:T.textMuted,fontSize:12}}>{f}</span>
                </div>
              ))}

              <p style={{color:T.textMuted,fontSize:12,fontWeight:600,marginTop:12,marginBottom:8}}>SHAP Feature Impact:</p>
              {(d.shapValues || []).map((s,si) => (
                <div key={si} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                  <span style={{color:T.textMuted,fontSize:11,width:100,flexShrink:0}}>{s.feature}</span>
                  <div style={{flex:1,height:6,borderRadius:3,background:T.glass,position:"relative"}}>
                    <div style={{
                      position:"absolute", height:"100%", borderRadius:3,
                      width:`${Math.abs(s.impact)*100*3}%`,
                      left: s.impact < 0 ? "auto" : "50%", right: s.impact < 0 ? "50%" : "auto",
                      background: s.direction === "risk" ? T.danger : s.direction === "protective" ? T.success : T.textDim,
                      transition:"width 0.8s ease"
                    }}/>
                    <div style={{position:"absolute",left:"50%",top:-2,width:1,height:10,background:T.textDim}}/>
                  </div>
                  <span style={{color: s.direction === "risk" ? T.danger : s.direction === "protective" ? T.success : T.textDim, fontSize:10,fontWeight:600,width:36,textAlign:"right"}}>
                    {s.impact > 0 ? "+" : ""}{(s.impact*100).toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      ))}

      {/* Organ Radar */}
      <GlassCard style={{marginBottom:18}}>
        <SectionHeader icon={Activity} title="Organ Health Map" subtitle="AI-assessed function scores"/>
        <div style={{height:240}}>
          <ResponsiveContainer>
            <RadarChart data={RADAR_DATA}>
              <PolarGrid stroke={T.border}/>
              <PolarAngleAxis dataKey="metric" tick={{fill:T.textMuted,fontSize:11}}/>
              <PolarRadiusAxis angle={90} domain={[0,100]} tick={false} axisLine={false}/>
              <Radar dataKey="score" stroke={T.primary} fill={T.primary} fillOpacity={0.2} strokeWidth={2}/>
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Trends */}
      <GlassCard style={{marginBottom:18}}>
        <SectionHeader icon={TrendingUp} title="6-Month Biomarker Trends"/>
        <div style={{height:200}}>
          <ResponsiveContainer>
            <AreaChart data={TREND_DATA_6M}>
              <defs>
                <linearGradient id="gGluc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={T.warning} stopOpacity={0.3}/><stop offset="100%" stopColor={T.warning} stopOpacity={0}/></linearGradient>
                <linearGradient id="gChol" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={T.accent} stopOpacity={0.3}/><stop offset="100%" stopColor={T.accent} stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid stroke={T.border} strokeDasharray="3 3"/>
              <XAxis dataKey="month" tick={{fill:T.textDim,fontSize:11}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:T.textDim,fontSize:10}} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{background:T.bg3,border:`1px solid ${T.border}`,borderRadius:12,color:T.text,fontSize:12}}/>
              <Area type="monotone" dataKey="glucose" stroke={T.warning} fill="url(#gGluc)" strokeWidth={2} name="Glucose"/>
              <Area type="monotone" dataKey="cholesterol" stroke={T.accent} fill="url(#gChol)" strokeWidth={2} name="Cholesterol"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Blood Work */}
      <GlassCard style={{marginBottom:18}}>
        <div onClick={() => toggle("blood")} style={{display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer"}}>
          <SectionHeader icon={Droplets} title={`Biochemical Markers (${displayBiochemData.length})`} color={T.accent}/>
          {expandedSections.blood ? <ChevronUp size={16} color={T.textDim}/> : <ChevronDown size={16} color={T.textDim}/>}
        </div>
        {expandedSections.blood && (
          <div style={{marginTop:8}}>
            {displayBiochemData.map((b,i) => (
              <div key={i} style={{display:"flex",alignItems:"center",padding:"10px 0",borderBottom: i < displayBiochemData.length-1 ? `1px solid ${T.border}` : "none"}}>
                <div style={{flex:1}}>
                  <p style={{color:T.text,fontSize:13,fontWeight:600}}>{b.name}</p>
                  <p style={{color:T.textDim,fontSize:10,marginTop:2}}>Range: {b.range}</p>
                </div>
                <div style={{textAlign:"right",marginRight:10}}>
                  <p style={{color:T.text,fontSize:14,fontWeight:700}}>{b.value}</p>
                  <p style={{color:T.textDim,fontSize:10}}>{b.unit}</p>
                </div>
                <Badge status={b.status}/>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Recommendations */}
      <GlassCard style={{marginBottom:18,background:`linear-gradient(135deg,${T.bg3} 0%,rgba(6,182,212,0.08) 100%)`}}>
        <SectionHeader icon={Sparkles} title="AI Recommendations" color={T.accent}/>
        {displayRecommendations.map((r,i) => (
          <div key={i} style={{display:"flex",gap:10,padding:10,borderRadius:12,background:T.glass,marginBottom:8}}>
            <div style={{
              width:22,height:22,borderRadius:7,flexShrink:0,marginTop:1,
              background: r.priority === "high" ? `${T.danger}20` : r.priority === "medium" ? `${T.warning}20` : `${T.success}20`,
              display:"flex",alignItems:"center",justifyContent:"center"
            }}>
              <span style={{fontSize:10,fontWeight:800,color: r.priority === "high" ? T.danger : r.priority === "medium" ? T.warning : T.success}}>{i+1}</span>
            </div>
            <div>
              <span style={{fontSize:10,fontWeight:600,color:T.accent,textTransform:"uppercase"}}>{r.category}</span>
              <p style={{color:T.textMuted,fontSize:12,lineHeight:1.5,marginTop:2}}>{r.text}</p>
            </div>
          </div>
        ))}
      </GlassCard>

      <div style={{padding:14,borderRadius:14,background:`${T.warning}08`,border:`1px solid ${T.warning}15`,marginBottom:100}}>
        <p style={{color:T.warning,fontSize:11,fontWeight:600,marginBottom:4}}>Medical Disclaimer</p>
        <p style={{color:T.textDim,fontSize:11,lineHeight:1.5}}>This AI analysis is for informational purposes only. Always consult a qualified healthcare provider.</p>
      </div>
    </div>
  );

  // ── PROFILE ──
  const ProfileScreen = () => (
    <div style={{animation: animateIn ? "slideUp 0.6s ease" : "fadeIn 0.01s"}}>
      <h2 style={{color:T.text,fontSize:22,fontWeight:800,marginBottom:24}}>Profile</h2>
      <div style={{textAlign:"center",marginBottom:24}}>
        <div style={{width:80,height:80,borderRadius:"50%",margin:"0 auto 14px",background:T.gradient1,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:`0 8px 30px ${T.primaryGlow}`}}>
          <User size={32} color="white"/>
        </div>
        <h3 style={{color:T.text,fontSize:18,fontWeight:700}}>{userName}</h3>
        <p style={{color:T.textDim,fontSize:12,marginTop:4}}>Member since {new Date().toLocaleDateString("en-US", {month:"short", year:"numeric"})}</p>
      </div>
      {[
        { icon:User, label:"Edit Profile", action: null },
        { icon:Watch, label:"Manage Wearables", action: () => navigate("wearable") },
        { icon:Shield, label:"Privacy & Security", action: null },
        { icon:Bell, label:"Notifications", action: null },
        { icon:FileText, label:"Report History", action: () => analysisComplete ? navigate("analysis") : navigate("upload") },
        { icon:Settings, label:"App Settings", action: null },
      ].map(({ icon:Ic, label, action }, i) => (
        <GlassCard key={i} onClick={action || (() => {})} style={{marginBottom:8,padding:14,display:"flex",alignItems:"center",gap:12,cursor:"pointer"}}>
          <Ic size={18} color={T.primaryLight}/><span style={{flex:1,color:T.text,fontSize:14,fontWeight:500}}>{label}</span>
          {!action && <span style={{fontSize:9,color:T.textDim,marginRight:4}}>Soon</span>}
          <ChevronRight size={16} color={T.textDim}/>
        </GlassCard>
      ))}
      <Btn variant="outline" onClick={onLogout} style={{marginTop:16}}>
        <LogOut size={16} color={T.danger}/><span style={{color:T.danger}}>Sign Out</span>
      </Btn>
    </div>
  );

  const navItems = [
    { id:"home", icon:Home, label:"Home" },
    { id:"upload", icon:FileUp, label:"Upload" },
    { id:"wearable", icon:Watch, label:"Wearable" },
    { id:"analysis", icon:BarChart3, label:"Analysis" },
    { id:"profile", icon:UserCircle, label:"Profile" },
  ];

  return (
    <div style={{minHeight:"100vh",background:T.bg,fontFamily:"'Inter',system-ui,sans-serif",position:"relative",overflow:"hidden"}}>
      <Orb size={250} color={T.primary} top="-5%" right="-10%"/>
      <Orb size={200} color={T.accent} bottom="20%" left="-10%" delay={3}/>
      <div style={{maxWidth:480,margin:"0 auto",padding:"20px 20px 100px",position:"relative",zIndex:1}}>
        {screen === "home" && <HomeScreen/>}
        {screen === "upload" && UploadScreen()}
        {screen === "wearable" && <WearableScreen/>}
        {screen === "analysis" && <AnalysisScreen/>}
        {screen === "profile" && <ProfileScreen/>}
      </div>
      <BottomNav screen={screen} navigate={navigate} items={navItems}/>
    </div>
  );
};

// ════════════════════════════════════════════
// DOCTOR APP
// ════════════════════════════════════════════
const DoctorApp = ({ onLogout, userName }) => {
  const [screen, setScreen] = useState("dashboard");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [animateIn, setAnimateIn] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const docNavTimerRef = useRef(null);

  useEffect(() => { return () => { if (docNavTimerRef.current) clearTimeout(docNavTimerRef.current); }; }, []);

  const navigate = (s) => { setAnimateIn(false); docNavTimerRef.current = setTimeout(() => { setScreen(s); setAnimateIn(true); }, 250); };

  const filteredPatients = PATIENTS.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));

  // ── DASHBOARD ──
  const DashboardScreen = () => (
    <div style={{animation: animateIn ? "slideUp 0.6s ease" : "fadeIn 0.01s"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
        <div>
          <p style={{color:T.textDim,fontSize:13}}>{new Date().getHours() < 12 ? "Good Morning" : new Date().getHours() < 17 ? "Good Afternoon" : "Good Evening"}, Dr. {userName}</p>
          <h1 style={{color:T.text,fontSize:22,fontWeight:800}}>Clinical Dashboard</h1>
        </div>
        <div style={{width:42,height:42,borderRadius:12,background:"linear-gradient(135deg,#3b82f6,#06b6d4)",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <Stethoscope size={20} color="white"/>
        </div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:20}}>
        {[
          { label:"Total Patients", value:PATIENTS.length, icon:Users, color:T.doctorAccent },
          { label:"High Risk", value:PATIENTS.filter(p => p.riskLevel === "risk").length, icon:AlertTriangle, color:T.danger },
          { label:"Pending Reviews", value:3, icon:ClipboardList, color:T.warning },
        ].map(({ label, value, icon:Ic, color }, i) => (
          <GlassCard key={i} style={{padding:14,textAlign:"center",animation:`slideUp 0.4s ease ${i*0.08}s both`}}>
            <Ic size={18} color={color} style={{marginBottom:6}}/>
            <p style={{color:T.text,fontSize:24,fontWeight:800}}>{value}</p>
            <p style={{color:T.textDim,fontSize:10,marginTop:2}}>{label}</p>
          </GlassCard>
        ))}
      </div>

      <GlassCard style={{marginBottom:20}}>
        <SectionHeader icon={Gauge} title="Patient Risk Distribution" color={T.doctorAccent}/>
        <div style={{height:200}}>
          <ResponsiveContainer>
            <PieChart>
              <Pie data={[
                { name:"Low Risk", value:2, fill:T.success },
                { name:"Moderate", value:2, fill:T.warning },
                { name:"High Risk", value:1, fill:T.danger },
              ]} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={5} dataKey="value">
              </Pie>
              <Tooltip contentStyle={{background:T.bg3,border:`1px solid ${T.border}`,borderRadius:12,color:T.text,fontSize:12}}/>
              <Legend wrapperStyle={{fontSize:11,color:T.textMuted}}/>
            </PieChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      <SectionHeader icon={AlertTriangle} title="Priority Alerts" color={T.danger}/>
      {[
        { patient:"Rajesh Venkatesh", alert:"HbA1c increased to 7.8% \u2014 medication review needed", severity:"critical", time:"2 hrs ago" },
        { patient:"Shanmuganathan P.", alert:"Fasting glucose trending upward for 6 months", severity:"high", time:"1 day ago" },
        { patient:"Karthik Sundaram", alert:"ALT elevated \u2014 liver function follow-up required", severity:"medium", time:"3 days ago" },
      ].map((a, i) => (
        <GlassCard key={i} style={{
          marginBottom:10,padding:14,
          border:`1px solid ${a.severity === "critical" ? T.danger : a.severity === "high" ? T.warning : T.accent}15`,
          animation:`slideUp 0.4s ease ${i*0.1+0.3}s both`
        }}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
            <span style={{color:T.text,fontSize:13,fontWeight:700}}>{a.patient}</span>
            <Badge status={a.severity === "critical" ? "risk" : a.severity === "high" ? "high" : "moderate"}/>
          </div>
          <p style={{color:T.textMuted,fontSize:12}}>{a.alert}</p>
          <p style={{color:T.textDim,fontSize:10,marginTop:4}}>{a.time}</p>
        </GlassCard>
      ))}
    </div>
  );

  // ── PATIENTS LIST ──
  const PatientsScreen = () => (
    <div style={{animation: animateIn ? "slideUp 0.6s ease" : "fadeIn 0.01s"}}>
      <SectionHeader icon={Users} title="My Patients" subtitle={`${PATIENTS.length} total`} color={T.doctorAccent}/>
      <Input icon={Search} placeholder="Search patients..." value={searchQuery}
        onChange={e => setSearchQuery(e.target.value)} style={{marginBottom:16}}/>
      {(filteredPatients || []).map((p, i) => (
        <GlassCard key={p.id} onClick={() => { setSelectedPatient(p); navigate("patient-detail"); }}
          style={{marginBottom:10,padding:16,cursor:"pointer",display:"flex",alignItems:"center",gap:14,animation:`slideUp 0.4s ease ${i*0.06}s both`}}>
          <div style={{
            width:46,height:46,borderRadius:14,flexShrink:0,
            background: p.riskLevel === "risk" ? `${T.danger}15` : p.riskLevel === "moderate" ? `${T.warning}15` : `${T.success}15`,
            display:"flex",alignItems:"center",justifyContent:"center",
            fontSize:14,fontWeight:800, color: p.riskLevel === "risk" ? T.danger : p.riskLevel === "moderate" ? T.warning : T.success
          }}>{p.avatar}</div>
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
              <span style={{color:T.text,fontSize:14,fontWeight:700}}>{p.name}</span>
              <Badge status={p.riskLevel}/>
            </div>
            <p style={{color:T.textDim,fontSize:11}}>{p.age}y \u2022 {p.gender} \u2022 Last: {p.lastVisit}</p>
            <div style={{display:"flex",gap:6,marginTop:4,flexWrap:"wrap"}}>
              {(p.conditions || []).map(c => (
                <span key={c} style={{fontSize:10,padding:"2px 8px",borderRadius:6,background:T.glass2,color:T.textMuted}}>{c}</span>
              ))}
            </div>
          </div>
          <div style={{textAlign:"center"}}>
            <ScoreRing score={p.overallScore} size={50} strokeWidth={5}/>
          </div>
        </GlassCard>
      ))}
    </div>
  );

  // ── PATIENT DETAIL ──
  const PatientDetailScreen = () => {
    const p = selectedPatient || PATIENTS[0];
    return (
      <div style={{animation: animateIn ? "slideUp 0.6s ease" : "fadeIn 0.01s"}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:24}}>
          <div onClick={() => navigate("patients")} style={{width:38,height:38,borderRadius:12,background:T.glass,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}}>
            <ArrowLeft size={18} color={T.text}/>
          </div>
          <div style={{flex:1}}>
            <h2 style={{color:T.text,fontSize:18,fontWeight:800}}>{p.name}</h2>
            <p style={{color:T.textDim,fontSize:12}}>{p.age}y \u2022 {p.gender} \u2022 Last visit: {p.lastVisit}</p>
          </div>
          <Badge status={p.riskLevel} large/>
        </div>

        <GlassCard hover3d style={{marginBottom:18,textAlign:"center"}}>
          <ScoreRing score={p.overallScore} size={120}/>
          <p style={{color:T.textMuted,fontSize:13,marginTop:10}}>Overall Health Score</p>
          <div style={{display:"flex",gap:6,justifyContent:"center",marginTop:10,flexWrap:"wrap"}}>
            {(p.conditions || []).map(c => (
              <span key={c} style={{fontSize:11,padding:"4px 12px",borderRadius:8,background:`${T.warning}15`,color:T.warning,fontWeight:600}}>{c}</span>
            ))}
          </div>
        </GlassCard>

        <SectionHeader icon={AlertTriangle} title="Disease Risk Assessment" color={T.warning}/>
        {DISEASE_RISKS.slice(0,3).map((d,i) => (
          <GlassCard key={i} style={{marginBottom:10,padding:14}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
              <span style={{color:T.text,fontSize:13,fontWeight:700}}>{d.disease}</span>
              <span style={{fontSize:22,fontWeight:800,color: d.risk >= 60 ? T.danger : d.risk >= 40 ? T.warning : T.success}}>{d.risk}%</span>
            </div>
            <div style={{height:4,borderRadius:2,background:T.glass}}>
              <div style={{height:"100%",borderRadius:2,width:`${d.risk}%`,background: d.risk >= 60 ? T.danger : d.risk >= 40 ? T.warning : T.success}}/>
            </div>
            <p style={{color:T.textDim,fontSize:11,marginTop:6}}>Model: {d.model} \u2022 Confidence: {d.confidence}%</p>
          </GlassCard>
        ))}

        <SectionHeader icon={Watch} title="Wearable Data Summary" subtitle="Fitbit Sense 2" color={T.success}/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:18}}>
          {[
            { label:"Avg HR",value:`${WEARABLE_DATA.heartRate.avg}`,unit:"bpm",color:T.danger },
            { label:"SpO2",value:`${WEARABLE_DATA.spo2.current}`,unit:"%",color:T.accent },
            { label:"Sleep",value:`${WEARABLE_DATA.sleep.total}`,unit:"hrs",color:T.primaryLight },
          ].map(({ label,value,unit,color },i) => (
            <GlassCard key={i} style={{padding:12,textAlign:"center"}}>
              <p style={{color,fontSize:20,fontWeight:800}}>{value}<span style={{fontSize:9,color:T.textDim}}>{unit}</span></p>
              <p style={{color:T.textDim,fontSize:10}}>{label}</p>
            </GlassCard>
          ))}
        </div>

        <SectionHeader icon={Stethoscope} title="Clinical Actions" color={T.doctorAccent}/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:20}}>
          {[
            { icon:Pill, label:"Prescribe", color:T.primary },
            { icon:Calendar, label:"Schedule Follow-up", color:T.accent },
            { icon:FileText, label:"Add Notes", color:T.success },
            { icon:ClipboardList, label:"Order Tests", color:T.warning },
          ].map(({ icon:Ic, label, color },i) => (
            <Btn key={i} variant="outline" small onClick={() => alert(label + " — coming soon!")} style={{padding:14,flexDirection:"column",gap:8,borderRadius:14,position:"relative"}}>
              <Ic size={20} color={color}/><span style={{fontSize:12}}>{label}</span>
              <span style={{position:"absolute",top:4,right:6,fontSize:8,color:T.textDim}}>Soon</span>
            </Btn>
          ))}
        </div>
      </div>
    );
  };

  // ── DOCTOR PROFILE ──
  const DoctorProfile = () => (
    <div style={{animation: animateIn ? "slideUp 0.6s ease" : "fadeIn 0.01s"}}>
      <h2 style={{color:T.text,fontSize:22,fontWeight:800,marginBottom:24}}>Doctor Profile</h2>
      <div style={{textAlign:"center",marginBottom:24}}>
        <div style={{width:80,height:80,borderRadius:"50%",margin:"0 auto 14px",background:"linear-gradient(135deg,#3b82f6,#06b6d4)",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <Stethoscope size={32} color="white"/>
        </div>
        <h3 style={{color:T.text,fontSize:18,fontWeight:700}}>Dr. {userName}</h3>
        <p style={{color:T.textDim,fontSize:12,marginTop:4}}>Member since {new Date().toLocaleDateString("en-US", {month:"short", year:"numeric"})}</p>
      </div>
      {[
        { icon:User, label:"Edit Profile", action: null },
        { icon:Users, label:"Patient Management", action: () => navigate("patients") },
        { icon:Shield, label:"Security Settings", action: null },
        { icon:Bell, label:"Alert Preferences", action: () => navigate("alerts") },
        { icon:Settings, label:"System Settings", action: null },
      ].map(({ icon:Ic, label, action },i) => (
        <GlassCard key={i} onClick={action || (() => {})} style={{marginBottom:8,padding:14,display:"flex",alignItems:"center",gap:12,cursor:"pointer"}}>
          <Ic size={18} color={T.doctorAccent}/><span style={{flex:1,color:T.text,fontSize:14,fontWeight:500}}>{label}</span>
          {!action && <span style={{fontSize:9,color:T.textDim,marginRight:4}}>Soon</span>}
          <ChevronRight size={16} color={T.textDim}/>
        </GlassCard>
      ))}
      <Btn variant="outline" onClick={onLogout} style={{marginTop:16}}>
        <LogOut size={16} color={T.danger}/><span style={{color:T.danger}}>Sign Out</span>
      </Btn>
    </div>
  );

  // ── ALERTS SCREEN ──
  const AlertsScreen = () => {
    const allAlerts = [
      { id:1, patient:"Rajesh Venkatesh", alert:"HbA1c increased to 7.8% \u2014 medication review needed", severity:"critical", time:"2 hrs ago", category:"Lab Result", read:false },
      { id:2, patient:"Shanmuganathan P.", alert:"Fasting glucose trending upward for 6 consecutive months", severity:"high", time:"1 day ago", category:"Trend Alert", read:false },
      { id:3, patient:"Karthik Sundaram", alert:"ALT elevated to 68 U/L \u2014 liver function follow-up required", severity:"high", time:"3 days ago", category:"Lab Result", read:false },
      { id:4, patient:"Rajesh Venkatesh", alert:"Fitbit detected irregular heart rhythm (3 episodes)", severity:"critical", time:"5 hrs ago", category:"Wearable", read:false },
      { id:5, patient:"Shanmuganathan P.", alert:"Sleep score dropped below 60 for 5 consecutive days", severity:"medium", time:"2 days ago", category:"Wearable", read:true },
      { id:6, patient:"Priya Krishnan", alert:"Vitamin D level still below range \u2014 supplement review due", severity:"medium", time:"5 days ago", category:"Follow-up", read:true },
      { id:7, patient:"Lakshmi Narayanan", alert:"TSH trending toward upper limit \u2014 dose adjustment may be needed", severity:"medium", time:"1 week ago", category:"Trend Alert", read:true },
      { id:8, patient:"Karthik Sundaram", alert:"BMI increased to 31.2 \u2014 weight management plan overdue", severity:"medium", time:"1 week ago", category:"Follow-up", read:true },
    ];
    const criticalCount = allAlerts.filter(a => a.severity === "critical").length;
    const unreadCount = allAlerts.filter(a => !a.read).length;

    return (
      <div style={{animation: animateIn ? "slideUp 0.6s ease" : "fadeIn 0.01s"}}>
        <SectionHeader icon={Bell} title="Alerts & Notifications" subtitle={`${unreadCount} unread \u2022 ${criticalCount} critical`} color={T.danger}/>

        {/* Alert Summary */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:20}}>
          {[
            { label:"Critical", value:criticalCount, color:T.danger },
            { label:"High", value:allAlerts.filter(a => a.severity === "high").length, color:T.warning },
            { label:"Medium", value:allAlerts.filter(a => a.severity === "medium").length, color:T.accent },
          ].map(({ label, value, color },i) => (
            <GlassCard key={i} style={{padding:14,textAlign:"center",border:`1px solid ${color}20`}}>
              <p style={{color,fontSize:24,fontWeight:800}}>{value}</p>
              <p style={{color:T.textDim,fontSize:10,marginTop:2}}>{label}</p>
            </GlassCard>
          ))}
        </div>

        {/* Alert List */}
        {allAlerts.map((a, i) => (
          <GlassCard key={a.id} onClick={() => {
            const p = PATIENTS.find(pt => pt.name === a.patient);
            if (p) { setSelectedPatient(p); navigate("patient-detail"); }
          }} style={{
            marginBottom:10, padding:14, cursor:"pointer",
            border:`1px solid ${a.severity === "critical" ? T.danger : a.severity === "high" ? T.warning : T.accent}15`,
            opacity: a.read ? 0.7 : 1,
            animation:`slideUp 0.4s ease ${i*0.06}s both`
          }}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                {!a.read && <div style={{width:8,height:8,borderRadius:"50%",background:T.primary,flexShrink:0}}/>}
                <span style={{color:T.text,fontSize:13,fontWeight:700}}>{a.patient}</span>
              </div>
              <Badge status={a.severity === "critical" ? "risk" : a.severity === "high" ? "high" : "moderate"}/>
            </div>
            <p style={{color:T.textMuted,fontSize:12,lineHeight:1.5}}>{a.alert}</p>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginTop:8}}>
              <span style={{fontSize:10,padding:"2px 8px",borderRadius:6,background:T.glass2,color:T.textDim}}>{a.category}</span>
              <span style={{color:T.textDim,fontSize:10}}>{a.time}</span>
            </div>
          </GlassCard>
        ))}
      </div>
    );
  };

  const navItems = [
    { id:"dashboard", icon:LayoutDashboard, label:"Dashboard" },
    { id:"patients", icon:Users, label:"Patients" },
    { id:"alerts", icon:Bell, label:"Alerts" },
    { id:"doctor-profile", icon:UserCircle, label:"Profile" },
  ];

  return (
    <div style={{minHeight:"100vh",background:T.bg,fontFamily:"'Inter',system-ui,sans-serif",position:"relative",overflow:"hidden"}}>
      <Orb size={250} color={T.doctorAccent} top="-5%" right="-10%"/>
      <Orb size={200} color={T.accent} bottom="20%" left="-10%" delay={3}/>
      <div style={{maxWidth:480,margin:"0 auto",padding:"20px 20px 100px",position:"relative",zIndex:1}}>
        {screen === "dashboard" && <DashboardScreen/>}
        {screen === "patients" && <PatientsScreen/>}
        {screen === "patient-detail" && <PatientDetailScreen/>}
        {screen === "alerts" && <AlertsScreen/>}
        {screen === "doctor-profile" && <DoctorProfile/>}
      </div>
      <BottomNav screen={screen} navigate={navigate} items={navItems}/>
    </div>
  );
};

// ════════════════════════════════════════════
// MAIN APP
// ════════════════════════════════════════════
export default function ProactiveHealthApp() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [role, setRole] = useState(null);
  const [userData, setUserData] = useState(null);
  const [transitioning, setTransitioning] = useState(false);

  const handleLogin = (r, user) => {
    setTransitioning(true);
    setTimeout(() => { setRole(r); setUserData(user || null); setLoggedIn(true); setTransitioning(false); }, 500);
  };

  const handleLogout = () => {
    setTransitioning(true);
    setTimeout(() => { setLoggedIn(false); setRole(null); setUserData(null); setTransitioning(false); }, 500);
  };

  return (
    <>
      <style>{globalStyles}</style>
      <div style={{
        opacity: transitioning ? 0 : 1,
        transform: transitioning ? "scale(0.97)" : "scale(1)",
        transition:"all 0.5s cubic-bezier(0.16,1,0.3,1)"
      }}>
        {!loggedIn ? <LoginScreen onLogin={handleLogin}/> :
          role === "doctor" ? <DoctorApp onLogout={handleLogout} userName={userData?.fullName || "Doctor"}/> : <PatientApp onLogout={handleLogout} userName={userData?.fullName || "Patient"}/>
        }
      </div>
    </>
  );
}
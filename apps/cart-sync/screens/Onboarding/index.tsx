import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  BackHandler,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ONBOARDING_COMPLETE_KEY } from "../../constants/storageKeys";
import { useNavigation, CommonActions } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "@adipeli/shared-types/src/navigation";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronRight, ArrowRight, AlertTriangle, TrendingUp, Zap, CheckCircle2, Bell } from "lucide-react-native";

import Svg, { Rect, Circle, Path, Ellipse, Defs, RadialGradient, Stop, LinearGradient as SvgLinearGradient, G } from "react-native-svg";

const { width, height } = Dimensions.get("window");
const rs = (s: number, m: number, l?: number) =>
  width < 375 ? s : width >= 414 ? (l ?? m) : m;

type NavProp = NativeStackNavigationProp<RootStackParamList>;

/* ─────────────────────────────────────────────
   SLIDE 1 — Inventory / Shelves illustration
───────────────────────────────────────────── */
const Slide1Illustration = () => (
  <>
    {/* Main SVG illustration — shelving unit with boxes */}
    <Svg width={width * 0.85} height={220} viewBox="0 0 320 220">
      <Defs>
        <SvgLinearGradient id="shelfGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1a5c35" stopOpacity="1" />
          <Stop offset="1" stopColor="#0d3320" stopOpacity="1" />
        </SvgLinearGradient>
        <RadialGradient id="glowGrad" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#4ade80" stopOpacity="0.3" />
          <Stop offset="1" stopColor="#4ade80" stopOpacity="0" />
        </RadialGradient>
        <SvgLinearGradient id="box1" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#a3e635" stopOpacity="1" />
          <Stop offset="1" stopColor="#65a30d" stopOpacity="1" />
        </SvgLinearGradient>
        <SvgLinearGradient id="box2" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#86efac" stopOpacity="1" />
          <Stop offset="1" stopColor="#16a34a" stopOpacity="1" />
        </SvgLinearGradient>
        <SvgLinearGradient id="box3" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#d9f99d" stopOpacity="1" />
          <Stop offset="1" stopColor="#84cc16" stopOpacity="1" />
        </SvgLinearGradient>
      </Defs>

      {/* Glow background */}
      <Ellipse cx="160" cy="110" rx="130" ry="90" fill="url(#glowGrad)" />

      {/* Shelf frame — back panel */}
      <Rect x="30" y="20" width="260" height="180" rx="8" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />

      {/* Shelf boards */}
      <Rect x="30" y="72" width="260" height="8" rx="2" fill="rgba(255,255,255,0.2)" />
      <Rect x="30" y="138" width="260" height="8" rx="2" fill="rgba(255,255,255,0.2)" />
      <Rect x="30" y="198" width="260" height="8" rx="2" fill="rgba(255,255,255,0.2)" />

      {/* Left vertical pole */}
      <Rect x="30" y="20" width="8" height="186" rx="2" fill="rgba(255,255,255,0.25)" />
      {/* Right vertical pole */}
      <Rect x="282" y="20" width="8" height="186" rx="2" fill="rgba(255,255,255,0.25)" />

      {/* ── Top shelf boxes ── */}
      {/* Box 1 - large */}
      <Rect x="52" y="36" width="52" height="36" rx="5" fill="url(#box1)" opacity="0.9" />
      <Rect x="52" y="36" width="52" height="8" rx="5" fill="rgba(255,255,255,0.2)" />
      <Path d="M52 44 L104 44" stroke="rgba(0,0,0,0.15)" strokeWidth="0.5" />
      {/* Box 1 label */}
      <Rect x="60" y="50" width="36" height="14" rx="3" fill="rgba(0,0,0,0.2)" />
      <Rect x="64" y="54" width="20" height="3" rx="1" fill="rgba(255,255,255,0.5)" />
      <Rect x="64" y="59" width="14" height="2" rx="1" fill="rgba(255,255,255,0.3)" />

      {/* Box 2 */}
      <Rect x="114" y="45" width="40" height="27" rx="5" fill="url(#box2)" opacity="0.9" />
      <Rect x="114" y="45" width="40" height="7" rx="5" fill="rgba(255,255,255,0.2)" />

      {/* Box 3 - small */}
      <Rect x="164" y="50" width="30" height="22" rx="4" fill="url(#box3)" opacity="0.9" />

      {/* Box 4 */}
      <Rect x="204" y="38" width="44" height="34" rx="5" fill="url(#box1)" opacity="0.85" />
      <Rect x="204" y="38" width="44" height="8" rx="5" fill="rgba(255,255,255,0.2)" />
      <Rect x="212" y="50" width="28" height="3" rx="1" fill="rgba(255,255,255,0.5)" />
      <Rect x="212" y="55" width="20" height="2" rx="1" fill="rgba(255,255,255,0.3)" />

      {/* ── Middle shelf boxes ── */}
      <Rect x="52" y="102" width="36" height="36" rx="5" fill="url(#box2)" opacity="0.9" />
      <Rect x="52" y="102" width="36" height="8" rx="5" fill="rgba(255,255,255,0.2)" />

      <Rect x="98" y="108" width="50" height="30" rx="5" fill="url(#box3)" opacity="0.9" />
      <Rect x="98" y="108" width="50" height="7" rx="5" fill="rgba(255,255,255,0.2)" />
      <Rect x="106" y="120" width="34" height="3" rx="1" fill="rgba(255,255,255,0.4)" />

      {/* QR scan icon on middle box */}
      <Rect x="160" y="104" width="44" height="34" rx="5" fill="url(#box1)" opacity="0.9" />
      <Rect x="165" y="110" width="14" height="14" rx="2" fill="rgba(255,255,255,0.3)" />
      <Rect x="167" y="112" width="4" height="4" rx="1" fill="rgba(255,255,255,0.7)" />
      <Rect x="173" y="112" width="4" height="4" rx="1" fill="rgba(255,255,255,0.7)" />
      <Rect x="167" y="118" width="4" height="4" rx="1" fill="rgba(255,255,255,0.7)" />
      <Rect x="174" y="119" width="8" height="2" rx="1" fill="rgba(255,255,255,0.5)" />

      <Rect x="214" y="100" width="58" height="38" rx="5" fill="url(#box2)" opacity="0.9" />
      <Rect x="214" y="100" width="58" height="8" rx="5" fill="rgba(255,255,255,0.2)" />
      <Rect x="222" y="114" width="36" height="3" rx="1" fill="rgba(255,255,255,0.5)" />
      <Rect x="222" y="120" width="26" height="2" rx="1" fill="rgba(255,255,255,0.3)" />

      {/* ── Bottom shelf — fewer items (some missing = low stock) ── */}
      <Rect x="52" y="158" width="46" height="40" rx="5" fill="url(#box3)" opacity="0.9" />
      <Rect x="52" y="158" width="46" height="8" rx="5" fill="rgba(255,255,255,0.2)" />

      {/* Empty slot indicator */}
      <Rect x="108" y="162" width="50" height="36" rx="5" fill="rgba(255,255,255,0.05)" stroke="rgba(251,191,36,0.5)" strokeWidth="1.5" strokeDasharray="4,3" />
      <Path d="M126 172 L142 188 M142 172 L126 188" stroke="rgba(251,191,36,0.5)" strokeWidth="1.5" />

      <Rect x="168" y="155" width="38" height="43" rx="5" fill="url(#box1)" opacity="0.85" />
      <Rect x="168" y="155" width="38" height="8" rx="5" fill="rgba(255,255,255,0.2)" />

      <Rect x="216" y="162" width="56" height="36" rx="5" fill="url(#box2)" opacity="0.9" />
      <Rect x="216" y="162" width="56" height="8" rx="5" fill="rgba(255,255,255,0.2)" />
      <Rect x="224" y="176" width="36" height="3" rx="1" fill="rgba(255,255,255,0.5)" />

      {/* Sync indicator — pulsing dot at corner */}
      <Circle cx="280" cy="30" r="6" fill="#4ade80" opacity="0.9" />
      <Circle cx="280" cy="30" r="10" fill="#4ade80" opacity="0.25" />
    </Svg>

    {/* Floating cards */}
    <View style={[s.floatCard, { top: rs(48, 58, 68), left: rs(16, 22, 28) }]}>
      <Text style={s.floatCardLabel}>TOTAL PRODUCTS</Text>
      <Text style={s.floatCardBig}>124</Text>
      <View style={s.floatCardRow}>
        <View style={[s.statusDot, { backgroundColor: "#4ade80" }]} />
        <Text style={s.floatCardSub}>All synced</Text>
      </View>
    </View>

    <View style={[s.floatCard, { bottom: rs(14, 20, 28), right: rs(16, 22, 28), alignItems: "flex-end" }]}>
      <View style={[s.floatCardRow, { marginBottom: 4 }]}>
        <AlertTriangle color="#fbbf24" size={11} />
        <Text style={[s.floatCardLabel, { color: "#fde68a" }]}>LOW STOCK</Text>
      </View>
      <Text style={s.floatCardBig}>5 items</Text>
      <Text style={s.floatCardSub}>Need reorder</Text>
    </View>

    <View style={[s.livePill, { bottom: rs(14, 20, 28), left: rs(16, 22, 28) }]}>
      <View style={s.liveDot} />
      <Text style={s.livePillText}>Live sync on</Text>
    </View>
  </>
);

/* ─────────────────────────────────────────────
   SLIDE 2 — Restock / One-Tap phone interface
───────────────────────────────────────────── */
const Slide2Illustration = () => (
  <>
    <Svg width={width * 0.9} height={230} viewBox="0 0 340 230">
      <Defs>
        <RadialGradient id="glow2" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#4ade80" stopOpacity="0.35" />
          <Stop offset="1" stopColor="#4ade80" stopOpacity="0" />
        </RadialGradient>
        <SvgLinearGradient id="phoneGrad2" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#1e293b" stopOpacity="1" />
          <Stop offset="1" stopColor="#0f172a" stopOpacity="1" />
        </SvgLinearGradient>
        <SvgLinearGradient id="screenBg2" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0d2618" stopOpacity="1" />
          <Stop offset="1" stopColor="#061409" stopOpacity="1" />
        </SvgLinearGradient>
        <SvgLinearGradient id="restockBtn" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#4ade80" stopOpacity="1" />
          <Stop offset="1" stopColor="#16a34a" stopOpacity="1" />
        </SvgLinearGradient>
        <SvgLinearGradient id="s2b1" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#86efac" stopOpacity="1" />
          <Stop offset="1" stopColor="#16a34a" stopOpacity="1" />
        </SvgLinearGradient>
        <SvgLinearGradient id="s2b2" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#a3e635" stopOpacity="1" />
          <Stop offset="1" stopColor="#65a30d" stopOpacity="1" />
        </SvgLinearGradient>
        <RadialGradient id="btnGlow2" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#4ade80" stopOpacity="0.45" />
          <Stop offset="1" stopColor="#4ade80" stopOpacity="0" />
        </RadialGradient>
      </Defs>

      {/* Background glow */}
      <Ellipse cx="170" cy="115" rx="140" ry="100" fill="url(#glow2)" />

      {/* ══ LEFT — Low stock alert card ══ */}
      <Rect x="8" y="62" width="92" height="100" rx="12" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      {/* Warning circle icon */}
      <Circle cx="54" cy="90" r="15" fill="rgba(251,191,36,0.18)" stroke="rgba(251,191,36,0.5)" strokeWidth="1.5" />
      <Path d="M54 83 L54 93" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
      <Circle cx="54" cy="97.5" r="1.8" fill="#fbbf24" />
      {/* Alert label */}
      <Rect x="20" y="112" width="60" height="4.5" rx="2.25" fill="rgba(251,191,36,0.65)" />
      <Rect x="24" y="120" width="52" height="3" rx="1.5" fill="rgba(255,255,255,0.2)" />
      {/* Stock level bars */}
      {[132, 141, 150].map((y, i) => (
        <G key={i}>
          <Rect x="18" y={y} width="72" height="5.5" rx="2.75" fill="rgba(255,255,255,0.05)" />
          <Rect x="18" y={y} width={16 + i * 9} height="5.5" rx="2.75"
            fill={i === 0 ? "rgba(239,68,68,0.55)" : i === 1 ? "rgba(251,191,36,0.5)" : "rgba(74,222,128,0.4)"} />
        </G>
      ))}

      {/* Flow arrow LEFT → CENTER */}
      <Path d="M102 112 L120 112" stroke="rgba(74,222,128,0.55)" strokeWidth="2" strokeLinecap="round" fill="none" strokeDasharray="4,3" />
      <Path d="M115 107 L122 112 L115 117" stroke="rgba(74,222,128,0.65)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      {/* ══ CENTER — Smartphone ══ */}
      {/* Phone body */}
      <Rect x="122" y="14" width="96" height="196" rx="18" fill="url(#phoneGrad2)" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      {/* Side power button */}
      <Rect x="216" y="54" width="3" height="22" rx="1.5" fill="rgba(255,255,255,0.2)" />
      {/* Volume buttons */}
      <Rect x="121" y="50" width="3" height="15" rx="1.5" fill="rgba(255,255,255,0.15)" />
      <Rect x="121" y="69" width="3" height="15" rx="1.5" fill="rgba(255,255,255,0.15)" />

      {/* Screen glass */}
      <Rect x="128" y="25" width="84" height="174" rx="14" fill="url(#screenBg2)" />

      {/* Pill notch */}
      <Rect x="152" y="28" width="36" height="8" rx="4" fill="rgba(0,0,0,0.65)" />

      {/* App header */}
      <Rect x="136" y="44" width="46" height="5" rx="2.5" fill="rgba(255,255,255,0.55)" />
      <Rect x="136" y="52" width="30" height="3.5" rx="1.75" fill="rgba(255,255,255,0.22)" />
      {/* Notification bell dot */}
      <Circle cx="196" cy="47" r="5" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      <Circle cx="199" cy="44" r="2.5" fill="#f87171" />

      {/* Divider */}
      <Rect x="134" y="61" width="72" height="0.75" fill="rgba(255,255,255,0.08)" />

      {/* Item rows */}
      {[
        { y: 66, w: 26, stock: 32, low: false, pct: 0.75 },
        { y: 88, w: 22, stock: 18, low: true,  pct: 0.28 },
        { y: 110, w: 28, stock: 11, low: true,  pct: 0.18 },
        { y: 132, w: 20, stock: 7,  low: true,  pct: 0.1  },
      ].map((item, i) => (
        <G key={i}>
          <Rect x="134" y={item.y} width="72" height="17" rx="5"
            fill={item.low ? "rgba(251,191,36,0.07)" : "rgba(255,255,255,0.04}"} />
          {/* Box icon */}
          <Rect x="138" y={item.y + 4} width="9" height="9" rx="2.5"
            fill={item.low ? "rgba(251,191,36,0.55)" : "url(#s2b1)"} opacity="0.95" />
          {/* Name */}
          <Rect x="151" y={item.y + 4} width={item.w} height="3.5" rx="1.75" fill="rgba(255,255,255,0.45)" />
          {/* Stock bar track */}
          <Rect x="151" y={item.y + 10} width="36" height="2.5" rx="1.25" fill="rgba(255,255,255,0.08)" />
          {/* Stock bar fill */}
          <Rect x="151" y={item.y + 10} width={36 * item.pct} height="2.5" rx="1.25"
            fill={item.low ? "#fbbf24" : "#4ade80"} opacity={item.low ? 0.7 : 0.6} />
          {/* Low dot badge */}
          {item.low
            ? <Circle cx="199" cy={item.y + 8.5} r="4" fill="rgba(251,191,36,0.75)" />
            : null}
        </G>
      ))}

      {/* Separator before button */}
      <Rect x="134" y="155" width="72" height="0.75" fill="rgba(255,255,255,0.08)" />

      {/* RESTOCK button glow */}
      <Ellipse cx="170" cy="170" rx="38" ry="16" fill="url(#btnGlow2)" />
      {/* RESTOCK button */}
      <Rect x="138" y="160" width="64" height="22" rx="11" fill="url(#restockBtn)" />
      {/* Button label bar */}
      <Rect x="148" y="168" width="44" height="5" rx="2.5" fill="rgba(255,255,255,0.88)" />
      {/* Tap ripple ring */}
      <Circle cx="170" cy="171" r="30" fill="none" stroke="rgba(74,222,128,0.28)" strokeWidth="1.2" />

      {/* Home bar */}
      <Rect x="153" y="192" width="34" height="3" rx="1.5" fill="rgba(255,255,255,0.18)" />

      {/* Flow arrow CENTER → RIGHT */}
      <Path d="M220 112 L236 112" stroke="rgba(74,222,128,0.55)" strokeWidth="2" strokeLinecap="round" fill="none" strokeDasharray="4,3" />
      <Path d="M231 107 L238 112 L231 117" stroke="rgba(74,222,128,0.65)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      {/* ══ RIGHT — Stacked restock boxes ══ */}
      {/* Bottom box */}
      <Rect x="244" y="148" width="38" height="30" rx="6" fill="url(#s2b1)" opacity="0.9" />
      <Rect x="244" y="148" width="38" height="9" rx="6" fill="rgba(255,255,255,0.2)" />
      <Rect x="252" y="161" width="22" height="3" rx="1.5" fill="rgba(255,255,255,0.5)" />
      <Rect x="252" y="167" width="15" height="2" rx="1" fill="rgba(255,255,255,0.3)" />

      {/* Middle box */}
      <Rect x="248" y="118" width="32" height="27" rx="5" fill="url(#s2b2)" opacity="0.85" />
      <Rect x="248" y="118" width="32" height="8" rx="5" fill="rgba(255,255,255,0.2)" />
      <Rect x="254" y="130" width="20" height="3" rx="1.5" fill="rgba(255,255,255,0.5)" />

      {/* Top box */}
      <Rect x="252" y="93" width="26" height="23" rx="5" fill="url(#s2b1)" opacity="0.75" />
      <Rect x="252" y="93" width="26" height="7" rx="5" fill="rgba(255,255,255,0.2)" />

      {/* Check badge */}
      <Circle cx="292" cy="80" r="16" fill="rgba(74,222,128,0.2)" stroke="rgba(74,222,128,0.5)" strokeWidth="1.5" />
      <Path d="M284 80 L289 86 L300 72" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      {/* Restocked label */}
      <Rect x="244" y="184" width="60" height="12" rx="6" fill="rgba(74,222,128,0.18)" stroke="rgba(74,222,128,0.4)" strokeWidth="1" />
      <Rect x="254" y="188" width="40" height="3.5" rx="1.75" fill="rgba(74,222,128,0.7)" />

      {/* Speed lines */}
      <Path d="M246 90 L268 90" stroke="rgba(74,222,128,0.3)" strokeWidth="1.2" strokeLinecap="round" />
      <Path d="M250 84" stroke="rgba(74,222,128,0.2)" strokeWidth="0.8" strokeLinecap="round" />
    </Svg>

    {/* Floating cards */}
    <View style={[s.floatCard, { top: rs(48, 58, 68), right: rs(14, 20, 26), alignItems: "flex-end" }]}>
      <Text style={s.floatCardLabel}>AUTO REORDER</Text>
      <View style={[s.toggleTrack, { marginVertical: 5 }]}>
        <View style={s.toggleThumb} />
      </View>
      <Text style={[s.floatCardSub, { color: "#4ade80" }]}>Enabled</Text>
    </View>

    <View style={[s.floatCard, { bottom: rs(10, 16, 22), left: rs(14, 20, 26) }]}>
      <Text style={s.floatCardLabel}>TODAY</Text>
      <Text style={s.floatCardBig}>3 restocked</Text>
      <View style={s.floatCardRow}>
        <Zap color="#4ade80" size={11} />
        <Text style={[s.floatCardSub, { color: "#4ade80" }]}>Saved 2h</Text>
      </View>
    </View>

    <View style={[s.notifPill, { bottom: rs(10, 16, 22), right: rs(14, 20, 26) }]}>
      <Bell color="#fff" size={11} />
      <Text style={s.livePillText}>Order placed!</Text>
    </View>
  </>
);

/* ─────────────────────────────────────────────
   SLIDE 3 — Analytics / Dashboard illustration
───────────────────────────────────────────── */
const Slide3Illustration = () => {
  const bars = [
    { h: 38, color: "#4ade80", opacity: 0.5 },
    { h: 55, color: "#4ade80", opacity: 0.65 },
    { h: 45, color: "#4ade80", opacity: 0.55 },
    { h: 78, color: "#4ade80", opacity: 1 },
    { h: 62, color: "#86efac", opacity: 0.8 },
    { h: 48, color: "#4ade80", opacity: 0.6 },
    { h: 88, color: "#a3e635", opacity: 1 },
  ];
  const maxH = 88;
  const chartH = 58;
  const barW = 20;
  const gap = 8;
  const startX = 36;
  const baseY = 184;

  return (
    <>
      <Svg width={width * 0.88} height={230} viewBox="0 0 320 230">
        <Defs>
          <RadialGradient id="glow3" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#4ade80" stopOpacity="0.3" />
            <Stop offset="1" stopColor="#4ade80" stopOpacity="0" />
          </RadialGradient>
          <SvgLinearGradient id="dashGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#1e293b" stopOpacity="1" />
            <Stop offset="1" stopColor="#0f172a" stopOpacity="1" />
          </SvgLinearGradient>
          <SvgLinearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#4ade80" stopOpacity="0.4" />
            <Stop offset="1" stopColor="#4ade80" stopOpacity="1" />
          </SvgLinearGradient>
        </Defs>

        {/* Glow */}
        <Ellipse cx="160" cy="115" rx="130" ry="95" fill="url(#glow3)" />

        {/* ── Main dashboard card ── */}
        <Rect x="24" y="18" width="272" height="185" rx="16" fill="url(#dashGrad)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />

        {/* Dashboard top bar */}
        <Rect x="24" y="18" width="272" height="36" rx="16" fill="rgba(255,255,255,0.07)" />
        {/* Rounded bottom corners fix */}
        <Rect x="24" y="38" width="272" height="16" fill="rgba(255,255,255,0.07)" />

        {/* Title */}
        <Rect x="38" y="28" width="60" height="5" rx="2.5" fill="rgba(255,255,255,0.5)" />
        <Rect x="38" y="36" width="40" height="3.5" rx="1.75" fill="rgba(255,255,255,0.25)" />

        {/* Dots top-right */}
        <Circle cx="265" cy="33" r="3" fill="rgba(74,222,128,0.8)" />
        <Circle cx="256" cy="33" r="3" fill="rgba(255,255,255,0.2)" />
        <Circle cx="247" cy="33" r="3" fill="rgba(255,255,255,0.2)" />

        {/* ── KPI row ── */}
        {/* KPI 1 */}
        <Rect x="34" y="62" width="72" height="42" rx="8" fill="rgba(74,222,128,0.12)" stroke="rgba(74,222,128,0.3)" strokeWidth="1" />
        <Rect x="42" y="70" width="30" height="4" rx="2" fill="rgba(255,255,255,0.4)" />
        <Rect x="42" y="77" width="48" height="8" rx="2" fill="#4ade80" opacity="0.9" />
        <Rect x="42" y="88" width="22" height="3" rx="1" fill="rgba(255,255,255,0.25)" />

        {/* KPI 2 */}
        <Rect x="116" y="62" width="72" height="42" rx="8" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <Rect x="124" y="70" width="28" height="4" rx="2" fill="rgba(255,255,255,0.4)" />
        <Rect x="124" y="77" width="44" height="8" rx="2" fill="rgba(255,255,255,0.5)" opacity="0.9" />
        <Rect x="124" y="88" width="18" height="3" rx="1" fill="rgba(255,255,255,0.25)" />

        {/* KPI 3 */}
        <Rect x="198" y="62" width="86" height="42" rx="8" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <Rect x="206" y="70" width="32" height="4" rx="2" fill="rgba(255,255,255,0.4)" />
        <Rect x="206" y="77" width="56" height="8" rx="2" fill="#a3e635" opacity="0.8" />
        <Rect x="206" y="88" width="24" height="3" rx="1" fill="rgba(255,255,255,0.25)" />

        {/* Section label */}
        <Rect x="34" y="114" width="50" height="4" rx="2" fill="rgba(255,255,255,0.35)" />
        <Rect x="258" y="114" width="28" height="4" rx="2" fill="rgba(74,222,128,0.5)" />

        {/* ── Bar chart ── */}
        {/* Grid lines */}
        {[0.25, 0.5, 0.75, 1].map((frac, i) => (
          <Path
            key={i}
            d={`M${startX} ${baseY - frac * chartH} L${startX + bars.length * (barW + gap) - gap} ${baseY - frac * chartH}`}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />
        ))}

        {/* Bars */}
        {bars.map((b, i) => {
          const bh = (b.h / maxH) * chartH;
          const x = startX + i * (barW + gap);
          return (
            <G key={i}>
              {/* Bar shadow */}
              <Rect x={x + 2} y={baseY - bh + 3} width={barW} height={bh} rx="4" fill="rgba(0,0,0,0.2)" />
              {/* Bar */}
              <Rect x={x} y={baseY - bh} width={barW} height={bh} rx="4" fill={b.color} opacity={b.opacity} />
              {/* Highlight top */}
              <Rect x={x} y={baseY - bh} width={barW} height={6} rx="4" fill="rgba(255,255,255,0.25)" />
            </G>
          );
        })}

        {/* Trend line over bars */}
        <Path
          d={`M${startX + barW / 2} ${baseY - (38 / maxH) * chartH}
              Q${startX + 1.5 * (barW + gap) + barW / 2} ${baseY - (55 / maxH) * chartH}
              ${startX + 2.5 * (barW + gap) + barW / 2} ${baseY - (45 / maxH) * chartH}
              T${startX + 4.5 * (barW + gap) + barW / 2} ${baseY - (62 / maxH) * chartH}
              T${startX + 6 * (barW + gap) + barW / 2} ${baseY - (88 / maxH) * chartH}`}
          stroke="url(#lineGrad)"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />

        {/* Day labels below */}
        {["M", "T", "W", "T", "F", "S", "S"].map((_d, i) => (
          <Rect key={i} x={startX + i * (barW + gap) + 7} y={baseY + 6} width={8} height={4} rx="2" fill="rgba(255,255,255,0.2)" />
        ))}

        {/* Magnify icon (analytics symbol) */}
        <Circle cx="288" cy="196" r="14" fill="rgba(74,222,128,0.15)" stroke="rgba(74,222,128,0.4)" strokeWidth="1" />
        <Circle cx="284" cy="192" r="6" stroke="#4ade80" strokeWidth="2" fill="none" />
        <Path d="M288 196 L293 201" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" />

        {/* Checkmark badge */}
        <Circle cx="36" cy="196" r="12" fill="rgba(74,222,128,0.2)" stroke="rgba(74,222,128,0.4)" strokeWidth="1" />
        <Path d="M30 196 L34 200 L42 190" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>

      {/* Floating cards */}
      <View style={[s.floatCard, { top: rs(48, 58, 68), left: rs(16, 22, 28) }]}>
        <Text style={s.floatCardLabel}>THIS WEEK</Text>
        <View style={s.floatCardRow}>
          <TrendingUp color="#4ade80" size={15} />
          <Text style={[s.floatCardBig, { color: "#4ade80" }]}>+23%</Text>
        </View>
        <Text style={s.floatCardSub}>vs last week</Text>
      </View>

      <View style={[s.floatCard, { bottom: rs(12, 18, 24), right: rs(16, 22, 28), alignItems: "flex-end" }]}>
        <Text style={s.floatCardLabel}>TOP SELLER</Text>
        <Text style={s.floatCardBig}>Latte</Text>
        <View style={[s.floatCardRow, { marginTop: 2 }]}>
          <CheckCircle2 color="#4ade80" size={11} />
          <Text style={s.floatCardSub}>142 sold</Text>
        </View>
      </View>
    </>
  );
};

const SLIDES = [
  {
    id: 1,
    gradient: ["#0a2e17", "#155228"] as [string, string],
    title: "Manage Store\nInventory",
    description: "Track all your products in real-time with smart stock management built for modern stores.",
    illustration: Slide1Illustration,
  },
  {
    id: 2,
    gradient: ["#021a14", "#054030"] as [string, string],
    title: "Restock with\nOne Tap",
    description: "Quick reorders, automated alerts, and bulk updates so you never miss a sale.",
    illustration: Slide2Illustration,
  },
  {
    id: 3,
    gradient: ["#0b2112", "#0f3d1f"] as [string, string],
    title: "Data-Driven\nDecisions",
    description: "Intelligent reorder suggestions based on your sales trends and inventory patterns.",
    illustration: Slide3Illustration,
  },
];

const SHEET_HEIGHT = rs(280, 310, 340);

const OnboardingScreen = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef<any>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const navigation = useNavigation<NavProp>();

  useEffect(() => {
    const backHandler = BackHandler.addEventListener("hardwareBackPress", () => {
      if (currentIndex === 0) { BackHandler.exitApp(); return true; }
      goTo(currentIndex - 1);
      return true;
    });
    return () => backHandler.remove();
  }, [currentIndex]);

  const goTo = (idx: number) => {
    Animated.sequence([
      Animated.timing(slideAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start();
    setCurrentIndex(idx);
    scrollViewRef.current?.scrollTo({ x: idx * width, animated: true });
  };

  const handleScrollEnd = (event: any) => {
    const newIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < SLIDES.length) {
      Animated.sequence([
        Animated.timing(slideAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();
      setCurrentIndex(newIndex);
    }
  };

  const markDone = () => {
    AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, "true").catch(console.error);
    navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: "sign-in" }] }));
  };

  const current = SLIDES[currentIndex];
  const isLast = currentIndex === SLIDES.length - 1;
  const sheetOpacity = slideAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.6] });
  const sheetTranslate = slideAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });

  return (
    <SafeAreaView style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={current.gradient[0]} />

      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        decelerationRate="fast"
        snapToInterval={width}
        scrollEventThrottle={16}
        style={StyleSheet.absoluteFill}
      >
        {SLIDES.map((slide) => {
          const Illustration = slide.illustration;
          return (
            <LinearGradient key={slide.id} colors={slide.gradient} style={[s.gradientPage, { width }]}>
              {/* Dot grid texture */}
              <View style={s.dotGrid} pointerEvents="none">
                {Array.from({ length: 80 }).map((_, i) => (
                  <View key={i} style={s.gridDot} />
                ))}
              </View>
              {/* Particle dots */}
              {[...Array(12)].map((_, i) => (
                <View
                  key={`p${i}`}
                  style={[s.particle, {
                    top: (i * 73 + 40) % (height - SHEET_HEIGHT - 60),
                    left: (i * 127 + 20) % (width - 20),
                    width: i % 3 === 0 ? 4 : 2,
                    height: i % 3 === 0 ? 4 : 2,
                    opacity: 0.15 + (i % 5) * 0.07,
                  }]}
                />
              ))}
              <Illustration />
            </LinearGradient>
          );
        })}
      </ScrollView>

      {/* Bottom white sheet */}
      <Animated.View style={[s.sheet, { opacity: sheetOpacity, transform: [{ translateY: sheetTranslate }] }]}>
        <View style={s.handle} />
        <Text style={s.slideNum}>{String(currentIndex + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}</Text>
        <Text style={s.title}>{current.title}</Text>
        <Text style={s.description}>{current.description}</Text>

        <View style={s.bottomRow}>
          <View style={s.dotsRow}>
            {SLIDES.map((_, idx) => (
              <TouchableOpacity key={idx} onPress={() => goTo(idx)}>
                <View style={[s.dot, idx === currentIndex ? [s.dotActive, { backgroundColor: current.gradient[1] }] : s.dotInactive]} />
              </TouchableOpacity>
            ))}
          </View>

          {isLast ? (
            <TouchableOpacity onPress={markDone} activeOpacity={0.85} style={s.getStartedWrapper}>
              <LinearGradient colors={current.gradient} style={s.getStartedBtn}>
                <Text style={s.getStartedText}>Get Started</Text>
                <ArrowRight color="#fff" size={18} />
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <View style={s.rightButtons}>
              <TouchableOpacity onPress={markDone} style={s.skipBtn}>
                <Text style={s.skipText}>Skip</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => goTo(currentIndex + 1)} activeOpacity={0.85} style={s.nextWrapper}>
                <LinearGradient colors={current.gradient} style={s.nextBtn}>
                  <ChevronRight color="#fff" size={22} />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a2e17" },

  gradientPage: {
    flex: 1,
    height,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    paddingBottom: SHEET_HEIGHT - 30,
  },

  dotGrid: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 28,
    opacity: 0.2,
  },
  gridDot: {
    width: 3, height: 3, borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  particle: {
    position: "absolute",
    borderRadius: 50,
    backgroundColor: "#4ade80",
  },

  /* Floating cards */
  floatCard: {
    position: "absolute",
    backgroundColor: "rgba(255,255,255,0.11)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  floatCardLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "rgba(255,255,255,0.55)",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 3,
  },
  floatCardBig: {
    fontSize: 20,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  floatCardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  floatCardSub: {
    fontSize: 11,
    color: "rgba(255,255,255,0.6)",
    fontWeight: "600",
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },

  livePill: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.11)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#4ade80" },
  livePillText: { fontSize: 11, fontWeight: "700", color: "#fff" },

  notifPill: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(251,191,36,0.18)",
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.35)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },

  toggleTrack: {
    width: 40, height: 22, borderRadius: 11,
    backgroundColor: "#4ade80",
    justifyContent: "center",
    alignItems: "flex-end",
    paddingHorizontal: 3,
  },
  toggleThumb: { width: 16, height: 16, borderRadius: 8, backgroundColor: "#fff" },

  /* Bottom sheet */
  sheet: {
    position: "absolute",
    bottom: 0, left: 0, right: 0,
    height: SHEET_HEIGHT,
    backgroundColor: "#fff",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: rs(24, 28, 32),
    paddingTop: 12,
    paddingBottom: rs(24, 32, 40),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 16,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: "#e2e8f0",
    alignSelf: "center",
    marginBottom: 16,
  },
  slideNum: {
    fontSize: 11, fontWeight: "800",
    color: "#cbd5e1", letterSpacing: 1.5, marginBottom: 6,
  },
  title: {
    fontSize: rs(24, 28, 32), fontWeight: "800",
    color: "#0f172a", letterSpacing: -0.8,
    lineHeight: rs(30, 35, 40),
    marginBottom: rs(6, 8, 10),
  },
  description: {
    fontSize: rs(13, 14, 15), color: "#64748b",
    lineHeight: rs(19, 21, 23),
    fontWeight: "500", flex: 1,
  },

  bottomRow: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between",
    marginTop: rs(12, 14, 16),
  },
  dotsRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
  dotInactive: { width: 8, backgroundColor: "#e2e8f0" },

  rightButtons: { flexDirection: "row", alignItems: "center", gap: 12 },
  skipBtn: { paddingVertical: 8, paddingHorizontal: 4 },
  skipText: { fontSize: 14, fontWeight: "600", color: "#94a3b8" },
  nextWrapper: {
    borderRadius: 50,
    shadowColor: "#166534", shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  nextBtn: {
    width: rs(48, 54, 60), height: rs(48, 54, 60),
    borderRadius: rs(24, 27, 30),
    justifyContent: "center", alignItems: "center",
  },
  getStartedWrapper: {
    borderRadius: 14,
    shadowColor: "#166534", shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  getStartedBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 22, paddingVertical: rs(13, 15, 16), borderRadius: 14,
  },
  getStartedText: {
    color: "#fff", fontSize: rs(14, 15, 16),
    fontWeight: "700", letterSpacing: 0.2,
  },
});

export default OnboardingScreen;

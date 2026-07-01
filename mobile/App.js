import React, { useRef, useState, useEffect } from "react";
import {
  SafeAreaView, ScrollView, View, Text, TextInput, TouchableOpacity,
  Pressable, Modal, Animated, Easing, Share, StyleSheet, Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import * as Haptics from "expo-haptics";
import {
  GENDERS, calculateLove, tierOf, buildMessage, userErrors, TIER_COLOR,
} from "./src/calc";

const C = {
  pink100: "#FFE3EC", pink300: "#FFB3C6", rose500: "#FF5D8F",
  purple200: "#E6D9FF", purple400: "#B79CED", white: "#FFFFFF",
  ink: "#5A3D55", inkSoft: "#8A6E86", ctaTop: "#FF4D6D", ctaBottom: "#C9184A",
  err: "#e0476f",
};

function haptic(style) {
  if (Platform.OS === "web") return;
  try { Haptics.impactAsync(style); } catch (_) {}
}

// ---- Soft "bubble" button: pill, gradient, glossy highlight, springy press ----
function BubbleButton({ title, onPress, variant = "primary", style }) {
  const scale = useRef(new Animated.Value(1)).current;
  const press = (to) =>
    Animated.spring(scale, { toValue: to, useNativeDriver: true, speed: 40, bounciness: 12 }).start();
  const secondary = variant === "secondary";
  return (
    <Animated.View style={[{ transform: [{ scale }], flex: style?.flex }, style]}>
      <Pressable
        onPressIn={() => press(0.94)}
        onPressOut={() => press(1)}
        onPress={onPress}
        style={styles.btnPress}
      >
        <LinearGradient
          colors={secondary ? [C.white, C.white] : [C.ctaTop, C.ctaBottom]}
          style={[styles.btn, secondary && styles.btnSecondary]}
        >
          <View style={styles.gloss} pointerEvents="none" />
          <Text style={[styles.btnText, secondary && styles.btnTextSecondary]}>{title}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

function Field({ label, error, children }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.err}>{error}</Text> : null}
    </View>
  );
}

function GenderSheet({ visible, value, onSelect, onClose }) {
  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose}>
        <Pressable style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>Gender</Text>
          {GENDERS.map((g) => {
            const active = g === value;
            return (
              <TouchableOpacity
                key={g}
                style={[styles.sheetRow, active && styles.sheetRowActive]}
                onPress={() => { onSelect(g); onClose(); }}
              >
                <Text style={[styles.sheetRowText, active && styles.sheetRowTextActive]}>{g}</Text>
                {active ? <Text style={styles.sheetCheck}>✓</Text> : null}
              </TouchableOpacity>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function UserCard({ heading, accent, data, setData, errors }) {
  const [sheet, setSheet] = useState(false);
  const set = (k) => (v) => setData({ ...data, [k]: v });
  return (
    <View style={styles.card}>
      <Text style={styles.cardHeading}>{accent} {heading}</Text>
      <Field label="Name" error={errors.name}>
        <TextInput
          style={[styles.input, errors.name && styles.inputInvalid]}
          value={data.name}
          onChangeText={set("name")}
          placeholder="e.g. Alex"
          placeholderTextColor="#c4afc0"
          maxLength={40}
          autoCorrect={false}
        />
      </Field>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Field label="Age" error={errors.meta}>
            <TextInput
              style={[styles.input, errors.meta && styles.inputInvalid]}
              value={data.age}
              onChangeText={(t) => set("age")(t.replace(/[^0-9]/g, "").slice(0, 3))}
              placeholder="18–100"
              placeholderTextColor="#c4afc0"
              keyboardType="number-pad"
            />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Gender">
            <TouchableOpacity
              style={[styles.input, styles.select, errors.meta && styles.inputInvalid]}
              onPress={() => setSheet(true)}
            >
              <Text style={data.gender ? styles.selectText : styles.selectPlaceholder}>
                {data.gender || "Choose…"}
              </Text>
              <Text style={styles.selectCaret}>▾</Text>
            </TouchableOpacity>
          </Field>
        </View>
      </View>
      <GenderSheet
        visible={sheet}
        value={data.gender}
        onSelect={set("gender")}
        onClose={() => setSheet(false)}
      />
    </View>
  );
}

const EMPTY = { name: "", age: "", gender: "" };
const NO_ERR = { name: "", meta: "" };

export default function App() {
  const [step, setStep] = useState(1);
  const [a, setA] = useState({ ...EMPTY });
  const [b, setB] = useState({ ...EMPTY });
  const [errA, setErrA] = useState({ ...NO_ERR });
  const [errB, setErrB] = useState({ ...NO_ERR });
  const [result, setResult] = useState(null);
  const [shareLabel, setShareLabel] = useState("Share 💌");

  const shake = useRef(new Animated.Value(0)).current;
  const heartScale = useRef(new Animated.Value(0)).current;
  const beat = useRef(new Animated.Value(1)).current;
  const countAnim = useRef(new Animated.Value(0)).current;
  const [shownScore, setShownScore] = useState(0);

  // Re-validate a card live only once it already has an error showing.
  useEffect(() => {
    if (errA.name || errA.meta) setErrA(userErrors(a));
  }, [a]); // eslint-disable-line
  useEffect(() => {
    if (errB.name || errB.meta) setErrB(userErrors(b));
  }, [b]); // eslint-disable-line

  const doShake = () => {
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const calculate = () => {
    const ea = userErrors(a);
    const eb = userErrors(b);
    setErrA(ea); setErrB(eb);
    if (ea.name || ea.meta || eb.name || eb.meta) { doShake(); return; }

    const score = calculateLove(a, b);
    const r = {
      score, tier: tierOf(score),
      message: buildMessage(a.name, b.name, score),
      names: { a: a.name.trim(), b: b.name.trim() },
    };
    setResult(r);
    setStep(2);
    haptic(Haptics.ImpactFeedbackStyle.Light);
  };

  // Drive the reveal animations whenever we land on step 2 with a result.
  useEffect(() => {
    if (step !== 2 || !result) return;
    heartScale.setValue(0);
    setShownScore(0);
    countAnim.setValue(0);

    Animated.spring(heartScale, { toValue: 1, useNativeDriver: true, bounciness: 14, speed: 6 }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(beat, { toValue: 1.08, duration: 300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(beat, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();

    const id = countAnim.addListener(({ value }) => setShownScore(Math.round(value)));
    Animated.timing(countAnim, {
      toValue: result.score, duration: 1200, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    }).start(() => setShownScore(result.score));
    return () => countAnim.removeListener(id);
  }, [step, result]);

  const reset = () => { setStep(1); setShareLabel("Share 💌"); };

  const onShare = async () => {
    if (!result) return;
    try {
      await Share.share({
        message: `💘 ${result.message} (${result.score}%) — via Love Calculator`,
      });
    } catch (_) {}
  };

  const tx = shake.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] });
  const heartColor = result ? TIER_COLOR[result.tier] : C.rose500;

  return (
    <LinearGradient colors={[C.pink100, C.purple200]} style={styles.bg}>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.h1}>Love Calculator 💘</Text>
          <Text style={styles.sub}>Find your spark in two taps.</Text>
          <Text style={styles.privacy}>🔒 We never store your data — it's forgotten instantly.</Text>
        </View>

        {step === 1 ? (
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <UserCard heading="You" accent="💗" data={a} setData={setA} errors={errA} />
            <UserCard heading="Them" accent="💜" data={b} setData={setB} errors={errB} />
            <Animated.View style={{ transform: [{ translateX: tx }] }}>
              <BubbleButton title="Calculate Love 💘" onPress={calculate} />
            </Animated.View>
            <View style={{ height: 24 }} />
          </ScrollView>
        ) : (
          <View style={styles.result}>
            <View style={styles.tierBadge}>
              <Text style={styles.tierBadgeText}>{result.tier}%</Text>
            </View>
            <Animated.View style={[styles.heartWrap, { transform: [{ scale: heartScale }] }]}>
              <Animated.Text style={[styles.heart, { color: heartColor, transform: [{ scale: beat }] }]}>
                ❤
              </Animated.Text>
              <Text style={styles.score}>{shownScore}%</Text>
            </Animated.View>
            <Text style={styles.names}>{result.names.a} ❤ {result.names.b}</Text>
            <Text style={styles.message}>{result.message}</Text>
            <View style={styles.btnRow}>
              <BubbleButton title={shareLabel} onPress={onShare} style={{ flex: 1 }} />
              <BubbleButton title="Try Again ↺" variant="secondary" onPress={reset} style={{ flex: 1 }} />
            </View>
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const shadow = (color, y, blur, opacity) =>
  Platform.select({
    ios: { shadowColor: color, shadowOffset: { width: 0, height: y }, shadowRadius: blur, shadowOpacity: opacity },
    android: { elevation: y + 2 },
    default: { boxShadow: `0 ${y}px ${blur}px rgba(0,0,0,${opacity})` },
  });

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, paddingHorizontal: 20 },
  header: { alignItems: "center", marginTop: 12, marginBottom: 14 },
  h1: { fontSize: 28, fontWeight: "800", color: C.ink },
  sub: { color: C.inkSoft, marginTop: 4 },
  privacy: { color: C.inkSoft, fontSize: 11.5, marginTop: 4, opacity: 0.9 },

  scroll: { paddingBottom: 16 },
  card: {
    backgroundColor: "rgba(255,255,255,0.82)", borderRadius: 28, padding: 16, marginBottom: 16,
    ...shadow("#7A4A80", 10, 24, 0.18),
  },
  cardHeading: { fontSize: 17, fontWeight: "700", color: C.ink, marginBottom: 10 },
  field: { marginBottom: 10 },
  label: { fontSize: 12.5, fontWeight: "700", color: C.inkSoft, marginBottom: 6, marginLeft: 6 },
  row: { flexDirection: "row", gap: 10 },
  input: {
    backgroundColor: C.white, borderRadius: 18, paddingVertical: 13, paddingHorizontal: 16,
    fontSize: 16, color: C.ink, borderWidth: 2, borderColor: "transparent",
  },
  inputInvalid: { borderColor: "#ff8aa6" },
  select: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  selectText: { fontSize: 16, color: C.ink },
  selectPlaceholder: { fontSize: 16, color: "#c4afc0" },
  selectCaret: { color: C.inkSoft, fontSize: 14 },
  err: { color: C.err, fontSize: 11.5, marginTop: 5, marginLeft: 6 },

  // bubble button
  btnPress: { borderRadius: 999 },
  btn: {
    borderRadius: 999, paddingVertical: 16, paddingHorizontal: 22, alignItems: "center",
    justifyContent: "center", overflow: "hidden", ...shadow("#C9184A", 8, 18, 0.4),
  },
  btnSecondary: { ...shadow("#7A4A80", 6, 14, 0.18) },
  gloss: {
    position: "absolute", top: 4, left: "12%", right: "12%", height: "42%",
    backgroundColor: "rgba(255,255,255,0.4)", borderRadius: 999,
  },
  btnText: { color: C.white, fontSize: 17, fontWeight: "800" },
  btnTextSecondary: { color: C.rose500 },

  // gender bottom sheet
  sheetBackdrop: { flex: 1, backgroundColor: "rgba(90,61,85,0.35)", justifyContent: "flex-end" },
  sheet: { backgroundColor: C.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 18, paddingBottom: 30 },
  sheetHandle: { alignSelf: "center", width: 44, height: 5, borderRadius: 999, backgroundColor: "#e7d6e4", marginBottom: 12 },
  sheetTitle: { fontSize: 16, fontWeight: "800", color: C.ink, marginBottom: 8, marginLeft: 6 },
  sheetRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingVertical: 15, paddingHorizontal: 16, borderRadius: 18, marginTop: 6, backgroundColor: "#FBF2F7",
  },
  sheetRowActive: { backgroundColor: C.pink100 },
  sheetRowText: { fontSize: 16, color: C.ink },
  sheetRowTextActive: { fontWeight: "800", color: C.rose500 },
  sheetCheck: { color: C.rose500, fontWeight: "800", fontSize: 16 },

  // result
  result: { flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 20 },
  tierBadge: { backgroundColor: "rgba(255,255,255,0.75)", paddingVertical: 5, paddingHorizontal: 14, borderRadius: 999 },
  tierBadgeText: { color: C.rose500, fontWeight: "700", fontSize: 12 },
  heartWrap: { width: 220, height: 220, alignItems: "center", justifyContent: "center", marginVertical: 6 },
  heart: { fontSize: 200, ...Platform.select({ android: { lineHeight: 210 } }) },
  score: { position: "absolute", fontSize: 46, fontWeight: "800", color: C.white },
  names: { fontSize: 20, fontWeight: "800", color: C.ink, marginTop: 6 },
  message: { fontSize: 16, color: C.inkSoft, textAlign: "center", marginTop: 8, maxWidth: 320, lineHeight: 22 },
  btnRow: { flexDirection: "row", gap: 12, marginTop: 26, alignSelf: "stretch" },
});

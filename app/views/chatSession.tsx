import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet,
    FlatList, KeyboardAvoidingView, Platform, Linking
} from "react-native";
import { useLocalSearchParams } from "expo-router";

type Msg = { id: string; role: "user" | "assistant"; content: string; liked?: boolean | null };

// Lokale FastAPI
const API_URL = "http://127.0.0.1:8040/chat";

// Router-Params → string
const toStr = (v: string | string[] | undefined) => Array.isArray(v) ? v[0] : v;

export default function ChatSessionScreen() {
    const params = useLocalSearchParams<{ preset?: string | string[]; focus?: string | string[]; autosend?: string | string[] }>();
    const preset   = toStr(params.preset);
    const focus    = toStr(params.focus);
    const autosend = toStr(params.autosend) === "1";

    const [input, setInput] = useState("");
    const [msgs, setMsgs] = useState<Msg[]>([]);
    const [sending, setSending] = useState(false);

    const listRef  = useRef<FlatList<Msg>>(null);
    const inputRef = useRef<TextInput>(null);
    const didAutoRef = useRef(false); // verhindert doppeltes Autosenden

    // Quickfrage vorbefüllen (nur fürs Feld – gesendet wird separat)
    useEffect(() => {
        if (preset && preset.length) setInput(preset);
    }, [preset]);

    // Tastatur fokussieren
    useEffect(() => {
        if (focus === "1") {
            const t = setTimeout(() => inputRef.current?.focus(), 150);
            return () => clearTimeout(t);
        }
    }, [focus]);

    const scrollToEnd = useCallback(() => {
        requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    }, []);
    useEffect(() => { scrollToEnd(); }, [msgs, scrollToEnd]);

    // 👉 Quickfrage automatisch senden, sobald der Screen da ist
    useEffect(() => {
        if (autosend && preset && !didAutoRef.current) {
            didAutoRef.current = true;
            void onSend(preset); // direkt senden (zeigt User-Bubble + Antwort)
        }
    }, [autosend, preset]); // eslint-disable-line react-hooks/exhaustive-deps

    // Text mit klickbaren „[📍 Route]“-Links (keine nackten URLs)
    const renderWithLinks = useCallback((text: string) => {
        const urlRe = /(https?:\/\/[^\s)]+)\b/gi;
        const normalized = text.replace(urlRe, (url) => {
            const isMaps = /google\.com\/maps/i.test(url);
            const label = isMaps ? "📍 Route" : "Link";
            return `[${label}](${url})`;
        });

        const parts: Array<{ t: string; url: string | null }> = [];
        const md = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
        let last = 0, m: RegExpExecArray | null;
        while ((m = md.exec(normalized))) {
            if (m.index > last) parts.push({ t: normalized.slice(last), url: null });
            parts.push({ t: m[1], url: m[2] });
            last = md.lastIndex;
        }
        if (last < normalized.length) parts.push({ t: normalized.slice(last), url: null });

        return (
            <Text>
                {parts.map((p, i) =>
                    p.url ? (
                        <Text key={i} style={styles.link} onPress={() => Linking.openURL(p.url!)}>
                            {p.t}
                        </Text>
                    ) : (
                        <Text key={i}>{p.t}</Text>
                    )
                )}
            </Text>
        );
    }, []);

    const sendToBackend = useCallback(async (text: string) => {
        const r = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: text }),
        });
        const data = await r.json().catch(() => ({}));
        return (data.answer as string) ?? "Leider keine Antwort erhalten.";
    }, []);

    // onSend akzeptiert optional einen expliziten Text (für Autosend)
    const onSend = useCallback(async (explicit?: string) => {
        const raw = explicit ?? input;
        const text = raw.trim();
        if (!text || sending) return;

        setSending(true);
        if (!explicit) setInput("");

        // User-Bubble
        const u: Msg = { id: String(Date.now()), role: "user", content: text };
        setMsgs((m) => [...m, u]);

        try {
            const answer = await sendToBackend(text);
            const a: Msg = { id: String(Date.now() + 1), role: "assistant", content: answer, liked: null };
            setMsgs((m) => [...m, a]);
        } catch {
            const a: Msg = {
                id: String(Date.now() + 1),
                role: "assistant",
                content: "⚠️ Fehler beim Abrufen der Antwort. Bitte später erneut versuchen.",
                liked: null
            };
            setMsgs((m) => [...m, a]);
        } finally {
            setSending(false);
        }
    }, [input, sending, sendToBackend]);

    const toggleLike = useCallback(async (id: string, val: boolean) => {
        setMsgs((m) => m.map(msg => msg.id === id ? { ...msg, liked: val } : msg));
        // Optional: Feedback ans Backend schicken (falls Route vorhanden)
        try {
            await fetch("http://127.0.0.1:8040/feedback", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message_id: id, like: val }),
            }).catch(() => {});
        } catch {}
    }, []);

    const renderItem = useCallback(({ item }: { item: Msg }) => {
        const isUser = item.role === "user";
        return (
            <View style={[styles.row, isUser ? { justifyContent: "flex-end" } : { justifyContent: "flex-start" }]}>
                {!isUser && (
                    <View style={[styles.avatar, { backgroundColor: "#111827" }]}>
                        <Text style={styles.avatarText}>CP</Text>
                    </View>
                )}
                <View style={[styles.bubble, isUser ? styles.user : styles.assistant]}>
                    {isUser ? <Text style={{ color: "#fff" }}>{item.content}</Text> : renderWithLinks(item.content)}
                    {!isUser && (
                        <View style={styles.feedbackRow}>
                            <TouchableOpacity
                                style={[styles.thumb, item.liked === true && styles.thumbActive]}
                                onPress={() => toggleLike(item.id, true)}
                                activeOpacity={0.7}
                            >
                                <Text>👍</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.thumb, item.liked === false && styles.thumbActive]}
                                onPress={() => toggleLike(item.id, false)}
                                activeOpacity={0.7}
                            >
                                <Text>👎</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
                {isUser && (
                    <View style={[styles.avatar, { backgroundColor: "#2563eb" }]}>
                        <Text style={styles.avatarText}>Du</Text>
                    </View>
                )}
            </View>
        );
    }, [renderWithLinks, toggleLike]);

    const keyExtractor = useCallback((m: Msg) => m.id, []);

    return (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.select({ ios: "padding", android: undefined })}>
            <FlatList
                ref={listRef}
                data={msgs}
                keyExtractor={keyExtractor}
                contentContainerStyle={{ padding: 16, paddingBottom: 12, flexGrow: 1 }}
                renderItem={renderItem}
                keyboardShouldPersistTaps="handled"
                onContentSizeChange={scrollToEnd}
            />

            <View style={styles.inputBar}>
                <TextInput
                    ref={inputRef}
                    value={input}
                    onChangeText={setInput}
                    placeholder="Frag etwas zum Parken…"
                    style={styles.input}
                    onSubmitEditing={() => onSend()}
                    returnKeyType="send"
                    editable={!sending}
                    autoCapitalize="none"
                    autoCorrect={false}
                />
                <TouchableOpacity style={[styles.sendBtn, sending && { opacity: 0.5 }]} onPress={() => onSend()} disabled={sending}>
                    <Text style={{ color: "#fff", fontWeight: "600" }}>{sending ? "…" : "Senden"}</Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "flex-end", marginBottom: 10 },
    avatar: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", marginHorizontal: 6 },
    avatarText: { color: "#fff", fontWeight: "700", fontSize: 12 },
    bubble: { padding: 12, borderRadius: 12, maxWidth: "78%" },
    user: { backgroundColor: "#111827" },
    assistant: { backgroundColor: "#e5e7eb" },
    inputBar: {
        flexDirection: "row", gap: 8, padding: 12,
        borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#e5e7eb",
        backgroundColor: "#fff"
    },
    input: { flex: 1, backgroundColor: "#f3f4f6", borderRadius: 10, paddingHorizontal: 12, height: 44 },
    sendBtn: { backgroundColor: "#111827", paddingHorizontal: 16, borderRadius: 10, justifyContent: "center" },
    feedbackRow: { flexDirection: "row", gap: 8, marginTop: 8, justifyContent: "flex-end" },
    thumb: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: "#fff" },
    thumbActive: { backgroundColor: "#d1fae5" },
    link: { textDecorationLine: "underline", color: "#1d4ed8" },
});
import React, { useCallback } from "react";
import { ScrollView, Text, TouchableOpacity, StyleSheet, Image, View } from "react-native";
import { useRouter, type Href } from "expo-router";

const exampleQuestions = [
    "Wo finde ich einen Parkplatz?",
    "Wo kann ich kostenlos parken (P+R)?",
    "Wie lange kann ich hier parken?",
    "Was kostet das Parken heute?",
];

export default function ChatbotHome() {
    const router = useRouter();

    const startChat = useCallback((preset?: string) => {
        // 👉 autosend=1 sorgt dafür, dass in der Chat-Session direkt gesendet wird
        const href: Href = {
            pathname: "/views/chatSession",
            params: { ...(preset ? { preset } : {}), autosend: "1", focus: "1" },
        };
        router.push(href);
    }, [router]);

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Image source={require("../../assets/images/Roberbot.png")} style={styles.image} />
            <Text style={styles.title}>Start chatting with ChattyPark now.</Text>
            <Text style={styles.subtitle}>Ich helfe dir beim Parken in Münster.</Text>

            <TouchableOpacity style={styles.button} onPress={() => startChat()}>
                <Text style={styles.buttonText}>Los geht’s</Text>
            </TouchableOpacity>

            <View style={{ width: "100%", gap: 8, marginTop: 8 }}>
                {exampleQuestions.map((q) => (
                    <TouchableOpacity key={q} style={styles.questionBox} onPress={() => startChat(q)}>
                        <Text>{q}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { padding: 24, alignItems: "center" },
    image: { width: 220, height: 300, marginBottom: 24, resizeMode: "contain" },
    title: { fontSize: 18, fontWeight: "bold", marginBottom: 4, textAlign: "center" },
    subtitle: { fontSize: 14, color: "#555", marginBottom: 20, textAlign: "center" },
    button: {
        backgroundColor: "#111827",
        paddingVertical: 12,
        paddingHorizontal: 32,
        borderRadius: 12,
        marginBottom: 16,
    },
    buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
    questionBox: {
        backgroundColor: "#eee",
        padding: 12,
        borderRadius: 10,
    },
});
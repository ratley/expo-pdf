import { PdfView, type PdfViewRef, clearCacheAsync, getPageThumbnailAsync, shareAsync } from "@ratley/expo-pdf";
import { Asset } from "expo-asset";
import { useEffect, useRef, useState } from "react";
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

const REMOTE_URL =
	"https://raw.githubusercontent.com/ratley/expo-pdf/1ff1fefc338b9b7ee560a1a1b9c26f9bb6fe3b42/example/assets/test-pages.pdf";

type DocumentId = "local" | "locked" | "remote" | "missing";

const DOCUMENTS: { id: DocumentId; label: string }[] = [
	{ id: "local", label: "12 pages" },
	{ id: "locked", label: "Locked" },
	{ id: "remote", label: "Remote" },
	{ id: "missing", label: "Broken" },
];

async function resolveSource(id: DocumentId): Promise<string> {
	switch (id) {
		case "local":
			return localUri(require("./assets/test-pages.pdf"));
		case "locked":
			return localUri(require("./assets/test-locked.pdf"));
		case "remote":
			return REMOTE_URL;
		case "missing":
			return "https://raw.githubusercontent.com/ratley/expo-pdf/master/does-not-exist.pdf";
	}
}

async function localUri(module: number): Promise<string> {
	const [asset] = await Asset.loadAsync(module);
	if (!asset.localUri) throw new Error("Asset has no local file");
	return asset.localUri;
}

export default function App() {
	return (
		<SafeAreaProvider>
			<SafeAreaView style={styles.screen} edges={["top", "left", "right", "bottom"]}>
				<Viewer />
			</SafeAreaView>
		</SafeAreaProvider>
	);
}

function Viewer() {
	const ref = useRef<PdfViewRef>(null);
	const [documentId, setDocumentId] = useState<DocumentId>("local");
	const [source, setSource] = useState<string | null>(null);
	const [mounted, setMounted] = useState(true);
	const [page, setPage] = useState(0);
	const [pageCount, setPageCount] = useState(0);
	const [passwordDraft, setPasswordDraft] = useState("");
	const [password, setPassword] = useState<string | undefined>();
	const [thumbnail, setThumbnail] = useState<string | null>(null);
	const [log, setLog] = useState<string[]>([]);

	const record = (line: string) => setLog((previous) => [line, ...previous].slice(0, 6));

	useEffect(() => {
		let active = true;
		setSource(null);
		setPage(0);
		setPageCount(0);
		setPassword(undefined);
		setPasswordDraft("");
		setThumbnail(null);
		resolveSource(documentId)
			.then((resolved) => active && setSource(resolved))
			.catch((error: Error) => record(`resolve failed: ${error.message}`));
		return () => {
			active = false;
		};
	}, [documentId]);

	const makeThumbnail = async () => {
		if (!source) return;
		try {
			setThumbnail(await getPageThumbnailAsync({ source, page: 2, width: 90, height: 116 }));
			record("thumbnail ok");
		} catch (error) {
			record(`thumbnail failed: ${(error as Error).message}`);
		}
	};

	const share = async () => {
		if (!source) return;
		try {
			await shareAsync(source);
			record("share opened");
		} catch (error) {
			record(`share failed: ${(error as Error).message}`);
		}
	};

	return (
		<View style={styles.screen}>
			<View style={styles.row}>
				{DOCUMENTS.map((doc) => (
					<Button
						key={doc.id}
						label={doc.label}
						selected={doc.id === documentId}
						onPress={() => setDocumentId(doc.id)}
					/>
				))}
			</View>

			<View style={styles.viewer}>
				{mounted && source ? (
					<PdfView
						ref={ref}
						style={styles.pdf}
						source={source}
						password={password}
						nativePasswordPrompt={false}
						spacing={8}
						onLoad={(event) => {
							setPageCount(event.nativeEvent.pageCount);
							record(`load: ${event.nativeEvent.pageCount} pages`);
						}}
						onPageChanged={(event) => {
							setPage(event.nativeEvent.page);
							record(`page: ${event.nativeEvent.page}`);
						}}
						onError={(event) => record(`error: ${event.nativeEvent.message}`)}
						onPasswordRequired={() => record("password required")}
						onScaleChanged={(event) => record(`scale: ${event.nativeEvent.scale.toFixed(2)}`)}
					/>
				) : (
					<Text style={styles.placeholder}>{mounted ? "Loading…" : "Viewer unmounted"}</Text>
				)}
				{thumbnail ? <Image source={{ uri: thumbnail }} style={styles.thumbnail} /> : null}
			</View>

			<View style={styles.row}>
				<Button label="Prev" disabled={page <= 1} onPress={() => ref.current?.prev()} />
				<Text style={styles.pageLabel}>
					{page} / {pageCount}
				</Text>
				<Button label="Next" disabled={pageCount === 0 || page >= pageCount} onPress={() => ref.current?.next()} />
				<Button label="Go to 7" onPress={() => ref.current?.goToPage(7)} />
			</View>

			<View style={styles.row}>
				<Button label="Thumbnail" onPress={makeThumbnail} />
				<Button label="Share" onPress={share} />
				<Button label={mounted ? "Unmount" : "Mount"} onPress={() => setMounted((value) => !value)} />
				<Button
					label="Clear cache"
					onPress={() => clearCacheAsync().then(() => record("cache cleared"))}
				/>
			</View>

			{documentId === "locked" ? (
				<View style={styles.row}>
					<TextInput
						accessibilityLabel="Password"
						value={passwordDraft}
						onChangeText={setPasswordDraft}
						placeholder="Password (expo)"
						autoCapitalize="none"
						autoCorrect={false}
						secureTextEntry
						returnKeyType="done"
						onSubmitEditing={() => setPassword(passwordDraft)}
						style={styles.input}
					/>
					<Button label="Unlock" onPress={() => setPassword(passwordDraft)} />
				</View>
			) : null}

			<ScrollView style={styles.log}>
				{log.map((line, index) => (
					<Text key={`${index}-${line}`} style={styles.logLine}>
						{line}
					</Text>
				))}
			</ScrollView>
		</View>
	);
}

function Button(props: { label: string; onPress: () => void; selected?: boolean; disabled?: boolean }) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={props.label}
			disabled={props.disabled}
			onPress={props.onPress}
			style={[styles.button, props.selected && styles.buttonSelected, props.disabled && styles.buttonDisabled]}
		>
			<Text style={[styles.buttonText, props.selected && styles.buttonTextSelected]}>{props.label}</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: "#f2f2f5" },
	row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, padding: 6 },
	viewer: { flex: 1, margin: 6, borderRadius: 8, overflow: "hidden", backgroundColor: "#d9d9de" },
	pdf: { flex: 1 },
	placeholder: { margin: 20, color: "#555" },
	thumbnail: {
		position: "absolute",
		right: 8,
		bottom: 8,
		width: 90,
		height: 116,
		borderWidth: 1,
		borderColor: "#888",
	},
	pageLabel: { minWidth: 56, textAlign: "center", fontVariant: ["tabular-nums"] },
	button: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, backgroundColor: "#fff" },
	buttonSelected: { backgroundColor: "#1c1c1e" },
	buttonDisabled: { opacity: 0.4 },
	buttonText: { color: "#1c1c1e", fontWeight: "600" },
	buttonTextSelected: { color: "#fff" },
	input: { flex: 1, height: 38, paddingHorizontal: 10, borderRadius: 6, backgroundColor: "#fff" },
	log: { maxHeight: 110, paddingHorizontal: 10 },
	logLine: { fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }), fontSize: 12, color: "#333" },
});

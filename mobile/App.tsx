import { StatusBar } from "expo-status-bar";
import { StyleSheet, View } from "react-native";
import UserScreen from "./src/screens/UserScreen";

export default function App() {
	return (
		<View style={styles.container}>
			<UserScreen />
			<StatusBar style="auto" />
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, alignItems: "center", justifyContent: "center" },
});

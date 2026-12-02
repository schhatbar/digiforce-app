import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState, Linking, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { fetchMobileAppVersion, type MobileAppVersionInfo } from "@api/appVersionApi";
import { AppButton } from "@components/ui/AppButton";
import { useAppTheme } from "@hooks/useAppTheme";
import { getInstalledBuildNumber } from "@utils/appBuild";

const RECHECK_INTERVAL_MS = 30 * 60 * 1000;

/**
 * Checks the backend on launch (and when the app returns to the foreground) for the
 * minimum supported build. Too-old builds see a blocking "Update required" screen;
 * builds older than the latest release get a one-time "Update available" prompt.
 * Fails open: if the check can't reach the server, the app works as before.
 */
export const AppUpdateGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const installed = useMemo(() => getInstalledBuildNumber(), []);
  const [info, setInfo] = useState<MobileAppVersionInfo | null>(null);
  const lastCheckRef = useRef(0);
  const softPromptShownRef = useRef(false);

  const check = useCallback(async () => {
    if (installed <= 0) return;
    lastCheckRef.current = Date.now();
    try {
      setInfo(await fetchMobileAppVersion());
    } catch {
      // Network or older backend without this endpoint: never block the user.
    }
  }, [installed]);

  useEffect(() => {
    void check();
    const sub = AppState.addEventListener("change", state => {
      if (state === "active" && Date.now() - lastCheckRef.current > RECHECK_INTERVAL_MS) {
        void check();
      }
    });
    return () => sub.remove();
  }, [check]);

  const updateRequired = !!info && info.minVersionCode > 0 && installed < info.minVersionCode;
  const updateAvailable =
    !!info && !updateRequired && info.latestVersionCode > 0 && installed < info.latestVersionCode;

  const openUpdate = useCallback(() => {
    if (info?.updateUrl) {
      void Linking.openURL(info.updateUrl).catch(() => undefined);
    }
  }, [info?.updateUrl]);

  useEffect(() => {
    if (!updateAvailable || softPromptShownRef.current) return;
    softPromptShownRef.current = true;
    const buttons: { text: string; style?: "cancel"; onPress?: () => void }[] = [
      { text: "Later", style: "cancel" }
    ];
    if (info?.updateUrl) buttons.push({ text: "Update", onPress: openUpdate });
    Alert.alert(
      "Update available",
      info?.message || "A newer version of DigiForce is available.",
      buttons
    );
  }, [updateAvailable, info?.message, info?.updateUrl, openUpdate]);

  if (!updateRequired) return <>{children}</>;
  return <UpdateRequiredScreen info={info} onUpdate={openUpdate} onRetry={check} />;
};

const UpdateRequiredScreen: React.FC<{
  info: MobileAppVersionInfo | null;
  onUpdate: () => void;
  onRetry: () => void;
}> = ({ info, onUpdate, onRetry }) => {
  const { theme } = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        safe: { flex: 1, backgroundColor: theme.colors.background },
        body: { flex: 1, justifyContent: "center", padding: theme.spacing(6), gap: theme.spacing(4) },
        title: { fontSize: 22, fontWeight: "700", color: theme.colors.text, textAlign: "center" },
        text: { fontSize: 15, lineHeight: 22, color: theme.colors.textSecondary, textAlign: "center" }
      }),
    [theme]
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <Text style={styles.title}>Update required</Text>
        <Text style={styles.text}>
          {info?.message ||
            "This version of DigiForce is no longer supported. Please install the latest version to continue."}
        </Text>
        {info?.updateUrl ? (
          <AppButton label="Download update" onPress={onUpdate} />
        ) : (
          <Text style={styles.text}>Ask your administrator for the latest app.</Text>
        )}
        <AppButton label="I've updated, check again" variant="outline" onPress={onRetry} />
      </View>
    </SafeAreaView>
  );
};

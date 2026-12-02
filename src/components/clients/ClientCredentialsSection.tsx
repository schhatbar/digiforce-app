import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelClientCredentialRequest,
  createClientCredential,
  createClientCredentialRequest,
  listClientCredentialRequests,
  listClientCredentials,
  listCredentialPlatforms,
  regenerateClientCredentialRequestLink,
  revealClientCredential,
  type ClientPlatformCredential
} from "@api/clientCredentialsApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppTextInput } from "@components/ui/AppTextInput";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { theme } from "@theme/theme";

type Props = {
  clientId: string;
  canView: boolean;
  canManage: boolean;
  canReveal: boolean;
};

export function ClientCredentialsSection({
  clientId,
  canView,
  canManage,
  canReveal
}: Props) {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [platformKey, setPlatformKey] = useState("meta");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedReqPlatforms, setSelectedReqPlatforms] = useState<string[]>([]);
  const [reqMessage, setReqMessage] = useState("");
  const [lastLink, setLastLink] = useState<string | null>(null);

  const { data: platforms = [] } = useQuery({
    queryKey: ["credential-platforms"],
    queryFn: listCredentialPlatforms,
    enabled: canView,
    staleTime: 60_000
  });

  const { data: credentials = [], isLoading: credsLoading } = useQuery({
    queryKey: ["client-credentials", clientId],
    queryFn: () => listClientCredentials(clientId),
    enabled: canView && Boolean(clientId)
  });

  const { data: requests = [], isLoading: reqsLoading } = useQuery({
    queryKey: ["client-credential-requests", clientId],
    queryFn: () => listClientCredentialRequests(clientId),
    enabled: canView && Boolean(clientId)
  });

  useEffect(() => {
    if (platforms.length && !platforms.some(p => p.key === platformKey)) {
      setPlatformKey(platforms[0].key);
    }
  }, [platforms, platformKey]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["client-credentials", clientId] });
    void queryClient.invalidateQueries({
      queryKey: ["client-credential-requests", clientId]
    });
  };

  const platformLabel = useMemo(
    () => platforms.find(p => p.key === platformKey)?.label ?? platformKey,
    [platforms, platformKey]
  );

  const saveMut = useMutationFeedback({
    mutationFn: () =>
      createClientCredential(clientId, {
        platformKey,
        platformLabel,
        username: username.trim(),
        password,
        notes: notes.trim() || undefined
      }),
    successMessage: "Credential saved",
    errorMessage: "Could not save credential",
    onSuccess: () => {
      setShowAdd(false);
      setUsername("");
      setPassword("");
      setNotes("");
      invalidate();
    }
  });

  const createReqMut = useMutationFeedback({
    mutationFn: () =>
      createClientCredentialRequest(clientId, {
        platforms: selectedReqPlatforms.map(key => {
          const found = platforms.find(p => p.key === key);
          return { key, label: found?.label ?? key, required: true };
        }),
        message: reqMessage.trim() || undefined
      }),
    successMessage: "Credential request created",
    errorMessage: "Could not create request",
    onSuccess: data => {
      if (data?.publicUrl) setLastLink(data.publicUrl);
      setSelectedReqPlatforms([]);
      setReqMessage("");
      invalidate();
    }
  });

  const onReveal = (cred: ClientPlatformCredential) => {
    Alert.alert(
      "Reveal password?",
      `Reveal password for ${cred.platformLabel}? This is audit-logged.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reveal",
          onPress: () => {
            void revealClientCredential(clientId, cred.id)
              .then(async revealed => {
                invalidate();
                Alert.alert(
                  revealed.platformLabel,
                  `User: ${revealed.username}\n\nPassword: ${revealed.password}`,
                  [
                    {
                      text: "Share",
                      onPress: () => {
                        void Share.share({ message: revealed.password });
                      }
                    },
                    { text: "Close", style: "cancel" }
                  ]
                );
              })
              .catch((err: { response?: { data?: { message?: string } } }) => {
                Alert.alert(
                  "Reveal failed",
                  err?.response?.data?.message ?? "Could not reveal password"
                );
              });
          }
        }
      ]
    );
  };

  const toggleReqPlatform = (key: string) => {
    setSelectedReqPlatforms(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const shareLink = (url: string) => {
    void Share.share({ message: url, title: "Credential request link" });
  };

  if (!canView) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.sectionTitle}>Credentials</Text>
      <Text style={styles.hint}>
        Passwords are encrypted. Prefer sending a request link so the client enters them.
      </Text>

      {credsLoading ? (
        <LoadingSpinner />
      ) : credentials.length === 0 ? (
        <Text style={styles.emptyText}>No stored credentials yet.</Text>
      ) : (
        credentials.map(cred => (
          <AppCard key={cred.id} style={styles.card}>
            <Text style={styles.cardTitle}>{cred.platformLabel}</Text>
            <LabelValueRow label="Username" value={cred.username} />
            <LabelValueRow
              label="Password"
              value={
                cred.hasPassword
                  ? cred.passwordHint
                    ? `Set · hint ${cred.passwordHint}`
                    : "Set"
                  : "No password"
              }
              isLast
            />
            {canReveal && cred.hasPassword ? (
              <AppButton
                label="Reveal"
                variant="outline"
                onPress={() => onReveal(cred)}
                style={styles.btnGap}
              />
            ) : null}
          </AppCard>
        ))
      )}

      {canManage ? (
        <>
          {!showAdd ? (
            <AppButton label="Add credential" onPress={() => setShowAdd(true)} />
          ) : (
            <AppCard style={styles.card}>
              <Text style={styles.cardTitle}>New credential</Text>
              <Text style={styles.meta}>Platform</Text>
              <View style={styles.chipRow}>
                {platforms.map(p => (
                  <Pressable
                    key={p.key}
                    onPress={() => setPlatformKey(p.key)}
                    style={[
                      styles.chip,
                      platformKey === p.key ? styles.chipActive : null
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        platformKey === p.key ? styles.chipTextActive : null
                      ]}
                    >
                      {p.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <AppTextInput
                label="Username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
              />
              <AppTextInput
                label="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
              <AppTextInput label="Notes" value={notes} onChangeText={setNotes} />
              <AppButton
                label="Save"
                onPress={() => {
                  if (!username.trim() || !password) {
                    Alert.alert("Validation", "Username and password are required.");
                    return;
                  }
                  saveMut.mutate(undefined);
                }}
                loading={saveMut.isPending}
              />
              <AppButton
                label="Cancel"
                variant="outline"
                onPress={() => setShowAdd(false)}
                style={styles.btnGap}
              />
            </AppCard>
          )}

          <Text style={styles.subTitle}>Credential request link</Text>
          <Text style={styles.meta}>Select platforms to request from the client</Text>
          <View style={styles.chipRow}>
            {platforms.map(p => {
              const on = selectedReqPlatforms.includes(p.key);
              return (
                <Pressable
                  key={p.key}
                  onPress={() => toggleReqPlatform(p.key)}
                  style={[styles.chip, on ? styles.chipActive : null]}
                >
                  <Text style={[styles.chipText, on ? styles.chipTextActive : null]}>
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <AppTextInput
            label="Message (optional)"
            value={reqMessage}
            onChangeText={setReqMessage}
          />
          <AppButton
            label="Create request & link"
            onPress={() => {
              if (!selectedReqPlatforms.length) {
                Alert.alert("Validation", "Select at least one platform.");
                return;
              }
              createReqMut.mutate(undefined);
            }}
            loading={createReqMut.isPending}
          />
        </>
      ) : null}

      {lastLink ? (
        <AppCard style={styles.linkCard}>
          <Text style={styles.cardTitle}>Share this link</Text>
          <Text style={styles.linkText} selectable>
            {lastLink}
          </Text>
          <AppButton label="Share link" onPress={() => shareLink(lastLink)} />
        </AppCard>
      ) : null}

      <Text style={styles.subTitle}>Requests</Text>
      {reqsLoading ? (
        <LoadingSpinner />
      ) : requests.length === 0 ? (
        <Text style={styles.emptyText}>No credential requests yet.</Text>
      ) : (
        requests.map(req => (
          <AppCard key={req.id} style={styles.card}>
            <Text style={styles.cardTitle}>
              {req.status}
              {req.publicExpiresAt
                ? ` · expires ${new Date(req.publicExpiresAt).toLocaleDateString()}`
                : ""}
            </Text>
            <Text style={styles.meta}>
              {req.platforms.map(p => p.label).join(", ")}
            </Text>
            {canManage && req.status === "Open" ? (
              <View style={styles.rowActions}>
                <AppButton
                  label="New link"
                  variant="outline"
                  onPress={() => {
                    void regenerateClientCredentialRequestLink(clientId, req.id)
                      .then(updated => {
                        if (updated.publicUrl) setLastLink(updated.publicUrl);
                        invalidate();
                      })
                      .catch(() => Alert.alert("Error", "Could not regenerate link"));
                  }}
                />
                <AppButton
                  label="Cancel"
                  variant="outline"
                  onPress={() => {
                    Alert.alert("Cancel request?", "The public link will stop working.", [
                      { text: "Keep", style: "cancel" },
                      {
                        text: "Cancel request",
                        style: "destructive",
                        onPress: () => {
                          void cancelClientCredentialRequest(clientId, req.id)
                            .then(invalidate)
                            .catch(() =>
                              Alert.alert("Error", "Could not cancel request")
                            );
                        }
                      }
                    ]);
                  }}
                />
              </View>
            ) : null}
          </AppCard>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: theme.spacing(4)
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  subTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
    marginTop: theme.spacing(3),
    marginBottom: theme.spacing(1)
  },
  hint: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(2)
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    marginBottom: theme.spacing(2)
  },
  card: {
    marginBottom: theme.spacing(2)
  },
  linkCard: {
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(2),
    backgroundColor: "#ECFDF5"
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(0.5)
  },
  meta: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(0.5)
  },
  linkText: {
    fontSize: 12,
    color: theme.colors.text,
    marginVertical: theme.spacing(1)
  },
  btnGap: {
    marginTop: theme.spacing(2)
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(1),
    marginBottom: theme.spacing(2)
  },
  chip: {
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(1),
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  chipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.text
  },
  chipTextActive: {
    color: "#FFFFFF"
  },
  rowActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(1),
    marginTop: theme.spacing(2)
  }
});

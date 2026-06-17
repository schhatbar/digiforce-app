import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton } from "@components/ui/AppButton";
import { AppTextInput } from "@components/ui/AppTextInput";
import { DigiForceLogo } from "@components/ui/DigiForceLogo";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useAuth } from "@hooks/useAuth";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { APP_NAME, APP_TAGLINE } from "@config/appConfig";
import { theme } from "@theme/theme";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters")
});

type FormValues = z.infer<typeof schema>;

export const LoginScreen: React.FC = () => {
  const { login, loading, loginError, clearLoginError } = useAuth();
  const { insets } = useLayoutInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors }
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: ""
    }
  });

  const onSubmit = async (values: FormValues) => {
    clearLoginError();
    setSubmitting(true);
    try {
      await login(values.email.trim(), values.password);
    } catch {
      // Error surfaced via loginError from AuthProvider
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = loading || submitting;

  const minScrollHeight = windowHeight - insets.top;

  return (
    <ScreenLayout>
      <View style={styles.container}>
        <KeyboardAwareScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { minHeight: minScrollHeight, paddingBottom: insets.bottom + theme.spacing(6) }
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <View style={styles.header}>
              <DigiForceLogo size={48} label={APP_NAME} />
              <Text style={styles.subtitle}>{APP_TAGLINE}</Text>
            </View>

            {loginError ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorBannerText}>{loginError}</Text>
              </View>
            ) : null}

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppTextInput
                  label="Email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="username"
                  placeholder="you@company.com"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.email?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppTextInput
                  label="Password"
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="password"
                  textContentType="password"
                  placeholder="••••••••"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.password?.message}
                />
              )}
            />

            <AppButton
              label={isBusy ? "Signing in..." : "Sign in"}
              onPress={handleSubmit(onSubmit)}
              loading={isBusy}
            />

            <Text style={styles.secureNote}>
              Sign in with your DigiForce account credentials.
            </Text>
          </View>
        </KeyboardAwareScrollView>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: theme.spacing(5),
    paddingTop: theme.spacing(6)
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    padding: theme.spacing(6),
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 4
  },
  header: {
    alignItems: "center",
    marginBottom: theme.spacing(5)
  },
  subtitle: {
    marginTop: theme.spacing(3),
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: "center"
  },
  errorBanner: {
    marginBottom: theme.spacing(3),
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FECACA",
    backgroundColor: theme.colors.errorSurface,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2)
  },
  errorBannerText: {
    color: "#991B1B",
    fontSize: 14
  },
  secureNote: {
    marginTop: theme.spacing(4),
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: "center"
  }
});

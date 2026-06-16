import React, { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Keyboard,
  type KeyboardEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View
} from "react-native";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton } from "@components/ui/AppButton";
import { AppTextInput } from "@components/ui/AppTextInput";
import { DigiForceLogo } from "@components/ui/DigiForceLogo";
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

const KEYBOARD_FIELD_GAP = theme.spacing(3);

export const LoginScreen: React.FC = () => {
  const { login, loading, loginError, clearLoginError } = useAuth();
  const { insets } = useLayoutInsets();
  const { height: windowHeight } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const passwordWrapRef = useRef<View>(null);
  const scrollYRef = useRef(0);
  const keyboardTopYRef = useRef(0);
  const pendingPasswordScrollRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  const scrollPasswordByKeyboardOverlap = useCallback((keyboardTopY: number) => {
    const measureAndScroll = () => {
      passwordWrapRef.current?.measureInWindow((_x, fieldY, _w, fieldH) => {
        const fieldBottom = fieldY + fieldH;
        const visibleBottom = keyboardTopY - KEYBOARD_FIELD_GAP;
        const overlap = fieldBottom - visibleBottom;

        if (overlap <= 0) {
          return;
        }

        scrollRef.current?.scrollTo({
          y: scrollYRef.current + overlap,
          animated: true
        });
      });
    };

    if (Platform.OS === "android") {
      setTimeout(measureAndScroll, 50);
      return;
    }

    requestAnimationFrame(measureAndScroll);
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const onKeyboardShow = (event: KeyboardEvent) => {
      keyboardTopYRef.current = event.endCoordinates.screenY;
      if (pendingPasswordScrollRef.current) {
        scrollPasswordByKeyboardOverlap(event.endCoordinates.screenY);
        pendingPasswordScrollRef.current = false;
      }
    };

    const onKeyboardHide = () => {
      keyboardTopYRef.current = 0;
      pendingPasswordScrollRef.current = false;
    };

    const showSub = Keyboard.addListener(showEvent, onKeyboardShow);
    const hideSub = Keyboard.addListener(hideEvent, onKeyboardHide);

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [scrollPasswordByKeyboardOverlap]);

  const onPasswordFocus = useCallback(() => {
    pendingPasswordScrollRef.current = true;
    if (keyboardTopYRef.current > 0) {
      scrollPasswordByKeyboardOverlap(keyboardTopYRef.current);
      pendingPasswordScrollRef.current = false;
    }
  }, [scrollPasswordByKeyboardOverlap]);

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
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[
            styles.scrollContent,
            { minHeight: minScrollHeight, paddingBottom: insets.bottom + theme.spacing(6) }
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={event => {
            scrollYRef.current = event.nativeEvent.contentOffset.y;
          }}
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

          <View ref={passwordWrapRef} collapsable={false}>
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
                  onFocus={onPasswordFocus}
                  onChangeText={onChange}
                  value={value}
                  error={errors.password?.message}
                />
              )}
            />
          </View>

          <AppButton
            label={isBusy ? "Signing in..." : "Sign in"}
            onPress={handleSubmit(onSubmit)}
            loading={isBusy}
          />

          <Text style={styles.secureNote}>
            Sign in with your DigiForce account credentials.
          </Text>
        </View>
      </ScrollView>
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

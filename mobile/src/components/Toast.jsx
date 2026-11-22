import {
  Animated,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTheme } from "../theme/ThemeContext";

const ToastContext = createContext(null);

/**
 * Lightweight themed toast host for the Expo web + native app. Keeps feedback
 * visually consistent with the web storefront without pulling in a web-only
 * toast library.
 */
export function ToastProvider({ children }) {
  const { theme, dark } = useTheme();
  const [toast, setToast] = useState(null);
  const opacity = useMemo(() => new Animated.Value(0), []);
  const timer = useRef(null);
  const themed = styles(theme, dark);

  const hide = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 160,
      useNativeDriver: true,
    }).start(() => setToast(null));
  }, [opacity]);

  const show = useCallback(
    (message, tone = "success") => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ message, tone });
      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
      timer.current = setTimeout(hide, 2800);
    },
    [hide, opacity],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const value = useMemo(
    () => ({
      showSuccess: (message) => show(message, "success"),
      showError: (message) => show(message, "error"),
      showInfo: (message) => show(message, "info"),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <View style={themed.host} pointerEvents="box-none">
          <Animated.View
            style={[
              themed.card,
              {
                opacity,
                borderLeftColor:
                  toast.tone === "error"
                    ? "#EF4444"
                    : dark
                      ? "#2DD4BF"
                      : "#0A7C6D",
              },
            ]}
          >
            <TouchableWithoutFeedback onPress={hide} accessibilityRole="button">
              <Text style={themed.message} accessibilityLiveRegion="polite">
                {toast.message}
              </Text>
            </TouchableWithoutFeedback>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return context;
}

const styles = (theme, dark) =>
  StyleSheet.create({
    host: {
      position: "absolute",
      top: 52,
      left: 0,
      right: 0,
      alignItems: "center",
      zIndex: 1000,
    },
    card: {
      maxWidth: "88%",
      borderRadius: 14,
      borderWidth: 1,
      borderLeftWidth: 4,
      borderColor: `${theme.primaryForestGreen}22`,
      borderLeftColor: dark ? "#2DD4BF" : "#0A7C6D",
      backgroundColor: theme.primaryWarmWhite,
      paddingHorizontal: 16,
      paddingVertical: 12,
      shadowColor: "#0A1120",
      shadowOpacity: 0.16,
      shadowRadius: 12,
      elevation: 6,
    },
    message: {
      color: theme.primaryForestGreen,
      fontSize: 14,
      fontWeight: "500",
      textAlign: "center",
    },
  });

export default ToastProvider;

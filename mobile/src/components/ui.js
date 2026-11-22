import { useEffect, useMemo } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

/** Soft pulsing placeholder block used by every list skeleton. */
export function ShimmerBlock({ theme, style }) {
  const opacity = useMemo(() => new Animated.Value(0.4), []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ backgroundColor: theme.primarySageGreen, opacity, borderRadius: 8 }, style]}
    />
  );
}

/** Skeleton rows for product / order style lists. */
export function SkeletonList({ theme, count = 4 }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Loading items">
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={{
            flexDirection: "row",
            gap: 12,
            backgroundColor: theme.primaryWarmWhite,
            borderColor: `${theme.primaryForestGreen}1a`,
            borderWidth: 1,
            borderRadius: 14,
            padding: 12,
            marginBottom: 12,
          }}
        >
          <ShimmerBlock theme={theme} style={{ width: 70, height: 70, borderRadius: 10 }} />
          <View style={{ flex: 1, justifyContent: "center", gap: 8 }}>
            <ShimmerBlock theme={theme} style={{ height: 14, width: "70%" }} />
            <ShimmerBlock theme={theme} style={{ height: 12, width: "45%" }} />
            <ShimmerBlock theme={theme} style={{ height: 10, width: "55%" }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Friendly, theme-aware empty state shared by mobile lists. */
export function EmptyState({
  theme,
  title = "Nothing here yet",
  description,
  actionLabel,
  onAction,
}) {
  return (
    <View style={[styles.empty, { borderColor: `${theme.primaryForestGreen}33` }]}>
      <Text style={[styles.title, { color: theme.primaryForestGreen }]}>{title}</Text>
      {description ? (
        <Text style={[styles.description, { color: theme.neutralMediumGray }]}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Text
          onPress={onAction}
          accessibilityRole="button"
          style={[
            styles.action,
            {
              backgroundColor: theme.secondaryGoldenHoney,
              color: theme.primaryWarmWhite,
            },
          ]}
        >
          {actionLabel}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    marginVertical: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 16,
  },
  title: { fontSize: 17, fontWeight: "700", textAlign: "center" },
  description: { fontSize: 13, textAlign: "center", marginTop: 8, lineHeight: 19 },
  action: {
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    fontWeight: "600",
    overflow: "hidden",
  },
});

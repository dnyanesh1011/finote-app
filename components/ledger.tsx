import React, { useCallback, useMemo, useState } from "react";
import { AccessibilityInfo, findNodeHandle, Keyboard, Pressable, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Moon, Sun } from "phosphor-react-native";
import Animated from "react-native-reanimated";
import { Row } from "./dashboard";
import { IconButton } from "./ui/controls";
import { SheetDismiss, BottomSheet, Header, EmptyState, ErrorState, Skeleton } from "./ui/surfaces";
import { Label, useColors } from "./ui/theme";
import { Scheme, space, radius } from "./ui/tokens";
import { usePressFeedback } from "./ui/motion";
import { Activity, ActivityRow, activityRows } from "@/utils/dashboard";
import type { Feed } from "@/utils/analytics";

export function Title({ title, scheme, change }: {
  title: string; scheme: Scheme; change: (mode: Scheme) => void;
}) {
  const next = scheme === "dark" ? "light" : "dark";
  const Icon = next === "light" ? Sun : Moon;
  return <Header title={title} action={<IconButton label={"Use " + next + " theme"}
    icon={<Icon color={useColors().accent} />} onPress={() => change(next)} />} />;
}

export function Tile({ trigger, label, onPress, selected, children }: React.PropsWithChildren<{
  trigger?: React.RefObject<View | null>; label: string; selected?: boolean; onPress: () => void;
}>) {
  const c = useColors();
  const feedback = usePressFeedback();
  return <Animated.View style={feedback.style}>
    <Pressable ref={trigger} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
      onPressIn={() => feedback.press(true)} onPressOut={() => feedback.press(false)}
      onPress={() => { feedback.tick(); onPress(); }}
      style={({ pressed }) => ({ minHeight: 48, padding: space.md, gap: space.sm,
        borderRadius: radius.md, backgroundColor: selected || pressed ? c.raised : c.surface,
        borderColor: selected ? c.accent : "transparent", borderWidth: 1 })}>
      {children}
    </Pressable>
  </Animated.View>;
}

export function Pending({ feed, label }: { feed: Feed<unknown>; label: string }) {
  if (feed.loading) return <><Skeleton label={"Loading " + label} /><Skeleton /></>;
  if (feed.error) return <ErrorState message={"Could not load " + label + "."} retry={feed.retry} />;
  return null;
}

export const inset = { paddingTop: space.lg, paddingBottom: space.xl };
export const section = { gap: space.lg, paddingBottom: space.lg };

const key = (item: ActivityRow) => item.id;
export function Ledger({ items, header, edit, empty }: {
  items: Activity[]; header: React.ReactElement; edit: (item: ActivityRow) => void; empty: boolean;
}) {
  const rows = useMemo(() => activityRows(items), [items]);
  const render = useCallback(({ item }: { item: ActivityRow }) => <Row {...item} edit={edit} />, [edit]);
  return <FlashList keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" data={rows} keyExtractor={key} renderItem={render}
    contentContainerStyle={inset} ListHeaderComponent={header}
    ListEmptyComponent={empty ? <EmptyState title="No transactions" hint="No activity matches this view." /> : null} />;
}

function Choice({ name, selected, choose, close }: { name: string; selected: boolean; choose: () => void; close: () => void }) {
  const dismiss = React.useContext(SheetDismiss);
  return <Tile label={name} selected={selected} onPress={() => {
    if (dismiss) dismiss(choose);
    else { choose(); close(); }
  }}>
    <Label tone={selected ? "accent" : "ink"}>{name}</Label>
  </Tile>;
}

export function Picker({ label, value, options, onChange }: {
  label: string; value: string; options: { id: string; name: string }[]; onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = React.useRef<View>(null);
  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    const restore = wasOpen.current && !open;
    wasOpen.current = open;
    if (!restore) return;
    const frame = requestAnimationFrame(() => {
      const id = findNodeHandle(trigger.current);
      if (id != null) AccessibilityInfo.setAccessibilityFocus(id);
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const name = options.find(option => option.id === value)?.name ?? "Choose";
  return <>
    <Tile trigger={trigger} label={label + ", " + name + ", change"} onPress={() => { Keyboard.dismiss(); setOpen(true); }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
        <Label tone="muted" variant="caption">{label}</Label>
        <Label variant="label" style={{ flex: 1 }}>{name}</Label>
        <Label tone="accent" variant="label">Change</Label>
      </View>
    </Tile>
    {open && <BottomSheet visible title={label} onClose={() => setOpen(false)}>
      <View style={{ gap: space.sm }}>
        {options.map(option => <Choice name={option.name} key={option.id} selected={option.id === value}
          choose={() => onChange(option.id)} close={() => setOpen(false)} />)}
      </View>
    </BottomSheet>}
  </>;
}

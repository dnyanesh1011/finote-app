import { router } from "expo-router";
import type { Destination } from "@/components/account";

export function go(to: Destination) {
  switch (to) {
    case "help": return router.push("/(modals)/help");
    case "profile": return router.push("/(modals)/profile-modal");
    case "edit": return router.push("/(modals)/update-profile-modal");
    case "password": return router.push("/(modals)/change-password-modal");
    case "security": return router.push({pathname:"/(modals)/setting-modal",params:{section:"security"}});
    case "settings": return router.push("/(modals)/setting-modal");
    case "search": return router.push("/(modals)/search-modal");
    case "rates": return router.push("/(modals)/exchange-rate-modal");
    case "statistics": return router.navigate("/(tabs)/statistics");
    case "wallet": return router.navigate("/(tabs)/wallet");
    default: return router.push({ pathname: "/(modals)/tools", params: { tool: to } });
  }
}

export const back = () => router.back();

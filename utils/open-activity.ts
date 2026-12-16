import { router } from "expo-router";
import { ActivityRow, editParams } from "./dashboard";

export function openActivity(row: ActivityRow) {
  const params = editParams(row);
  if (params) router.push({ pathname: "/(modals)/transaction-modal", params });
}

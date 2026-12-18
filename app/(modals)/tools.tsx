import React from "react";
import { useLocalSearchParams } from "expo-router";
import { Calculator, ExportForm } from "@/components/tools";
import { useAuth } from "@/context/auth-context";
import { saveExport } from "@/services/local-export";
import { back } from "@/utils/account-routes";

export default function ToolsRoute() {
  const { user } = useAuth();
  const uid = user?.uid;
  const { tool } = useLocalSearchParams<{ tool?: string }>();
  if (!uid) return null;
  if (tool === "export") return <ExportForm key={uid} email={user?.email} back={back}
    save={(from, through, active) => saveExport(uid, from, through, active)} />;
  return <Calculator key={JSON.stringify([uid, tool])} kind={tool === "split" ? "split" : "loan"} back={back} />;
}

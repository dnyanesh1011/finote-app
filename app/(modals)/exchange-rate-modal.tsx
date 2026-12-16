import React from "react";
import { Exchange } from "@/components/discovery";
import { useAuth } from "@/context/auth-context";
import { fetchQuote, rateSources } from "@/services/currency-service";
import { back } from "@/utils/account-routes";

export default function ExchangeRoute() {
  const uid = useAuth().user?.uid;
  return uid ? <Exchange key={uid} load={fetchQuote} sources={rateSources} back={back} /> : null;
}

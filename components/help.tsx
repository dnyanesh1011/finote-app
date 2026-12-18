import { MagnifyingGlass } from "phosphor-react-native";
import React,{useState} from "react";
import { View } from "react-native";
import { searchHelp } from "@/utils/help";
import { Page } from "./account";
import { Field } from "./ui/controls";
import { Label,useColors } from "./ui/theme";
import { space } from "./ui/tokens";
import { Tile } from "./ledger";

export function Help({back}:{back:()=>void}) {
  const [query,search]=useState("");
  const [opened,open]=useState("");
  const c=useColors();
  const results=searchHelp(query);
  return <Page title="Get Help" back={back}>
    <Field label="Search help" prefix={<MagnifyingGlass size={20} color={c.accent} />} placeholder="Search wallets, passwords, privacy..." value={query} onChangeText={term=>{search(term);open("");}} returnKeyType="search" />
    {!results.length && <Label accessibilityLiveRegion="polite">No articles found. Try a shorter phrase.</Label>}
    {results.map(({group,articles})=><View key={group} style={{borderRadius:16,overflow:"hidden",gap:space.xs}}>
      <Label variant="section" accessibilityRole="header">{group}</Label>
      {articles.map(([title,...steps])=><View key={title} style={{gap:space.sm}}>
        <Tile row label={title + (opened===title ? ", collapse" : ", expand")} onPress={()=>open(opened===title ? "" : title)}>
          <View style={{flexDirection:"row",alignItems:"center",gap:space.sm}}>
            <Label variant="label" style={{flex:1}}>{title}</Label>
            <Label tone="accent" variant="section">{opened===title ? "\u2212" : "+"}</Label>
          </View>
        </Tile>
        {opened===title && steps.map((step,i)=><Label key={step} style={{paddingHorizontal:space.md}}>{i+1}. {step}</Label>)}
      </View>)}
    </View>)}
  </Page>;
}

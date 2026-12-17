import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { PreviewRoot } from "./preview-root";
import { HomeSample } from "./dashboard-preview";
import { WalletSample, ReportSample } from "./ledger-preview";
import { Settings } from "@/components/account";
import CustomTabs from "@/components/custom-tabs";

const Tabs = createBottomTabNavigator();
export default function TabPreview() {
  return <PreviewRoot>{() => <NavigationContainer>
    <Tabs.Navigator tabBar={props => <CustomTabs {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: "Home" }} >
        {({ navigation }) => <HomeSample review={() => navigation.navigate("wallet")} />}
      </Tabs.Screen>
      <Tabs.Screen name="statistics" options={{ title: "Statistics" }} component={ReportSample} />
      <Tabs.Screen name="wallet" options={{ title: "Wallet" }} component={WalletSample} />
      <Tabs.Screen name="more" options={{ title: "More" }}>
        {({ navigation }) => <Settings back={() => navigation.navigate("index")} />}
      </Tabs.Screen>
    </Tabs.Navigator>
  </NavigationContainer>}</PreviewRoot>;
}

import { navigationMotion } from "@/components/ui/tokens"
import CustomTabs from "@/components/custom-tabs"
import { useAuth } from "@/context/auth-context"
import { Tabs } from "expo-router"
import React from "react"

export default function Layout() {
  const { user } = useAuth()
  if (!user) {
    return null // or <Redirect href="/(auth)/sign-up" />
  }
  return (
      <Tabs tabBar={props => <CustomTabs {...props} />} screenOptions={{ headerShown: false, animation: navigationMotion.tab }}>
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="statistics" options={{ title: "Statistics" }}></Tabs.Screen>
        <Tabs.Screen name="wallet" options={{ title: "Wallet" }}></Tabs.Screen>
        <Tabs.Screen name="more" options={{ title: "More" }}></Tabs.Screen>
      </Tabs>
  )
}

// const styles = StyleSheet.create({})

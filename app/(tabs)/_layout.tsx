import Animated,{runOnUI,useAnimatedStyle,useSharedValue,withTiming,type SharedValue} from "react-native-reanimated"
import { Lifecycle } from "@/context/lifecycle"
import { enterCurve } from "@/utils/motion-profile"
import { useColors } from "@/components/ui/theme"
import { TabHeight, MeasureTab } from "@/components/ui/tab-clearance"
import { useIsFocused } from "@react-navigation/native"
import { View } from "react-native"
import { Covered } from "@/context/device-lock"
import { useMotionPolicy } from "@/components/ui/motion"
import { choreography,entryOffset,insetDistance,tabTransition,TabTravel } from "@/utils/tab-motion"
import CustomTabs from "@/components/custom-tabs"
import { useAuth } from "@/context/auth-context"
import { Tabs } from "expo-router"
import React from "react"

const Offset=React.createContext<SharedValue<number>|null>(null)

// One visual offset for the incoming content. The navigator owns focus and attachment.
function Plane({index,width,children}:React.PropsWithChildren<{index:number;width:number}>) {
  const offset=useSharedValue(0)
  const previous=React.useRef(index)
  React.useLayoutEffect(()=>()=>{ if(width) offset.value=0 },[width,offset])
  React.useLayoutEffect(()=>{
    const distance=insetDistance(width,index-previous.current)
    previous.current=index
    if (!distance) return
    runOnUI((target:number)=>{
      "worklet"
      const start=entryOffset(offset.value,target)
      offset.value=start
      offset.value=withTiming(0,{
        duration:choreography.inset*Math.sqrt(Math.abs(start/target)),easing:enterCurve,
      })
    })(distance)
  },[offset,index,width])
  return <Offset.Provider value={width ? offset : null}>{children}</Offset.Provider>
}

function TabScene({children}:React.PropsWithChildren) {
  const {canvas}=useColors()
  const focused=useIsFocused()
  const observer=React.useContext(Lifecycle)
  React.useEffect(()=>{observer?.mount()},[observer])
  const offset=React.useContext(Offset)
  const shift=useAnimatedStyle(()=>({transform:[{translateX:focused && offset ? offset.value : 0}]}))
  return <Animated.View style={offset ? [{flex:1,backgroundColor:canvas,overflow:"hidden"},shift] : {flex:1,backgroundColor:canvas,overflow:"hidden"}} pointerEvents={focused?"auto":"none"} accessibilityElementsHidden={!focused}
    importantForAccessibility={focused?"auto":"no-hide-descendants"}>{children}</Animated.View>
}

export default function Layout() {
  const [height,measure]=React.useState(0)
  const [width,resize]=React.useState(0)
  const {reduced}=useMotionPolicy()
  const {canvas}=useColors()
  const covered=React.useContext(Covered)
  const travel=React.useContext(TabTravel)
  const inset=travel===2 && !reduced && !covered ? width : 0
  const options=React.useMemo(()=>({headerShown:false,sceneStyle:{backgroundColor:canvas},...tabTransition(width,reduced || covered,travel)}),[width,reduced,covered,canvas,travel])
  const { user } = useAuth()
  if (!user) {
    return null // or <Redirect href="/(auth)/sign-up" />
  }
  return (
    <View style={{flex:1,backgroundColor:canvas,overflow:"hidden"}} onLayout={event=>resize(event.nativeEvent.layout.width)}>
    <MeasureTab.Provider value={measure}><TabHeight.Provider value={height}>
      <Tabs layout={({state,children})=><Plane index={state.index} width={inset}>{children}</Plane>} tabBar={props => <CustomTabs {...props} />} screenLayout={({children})=><TabScene>{children}</TabScene>} screenOptions={options}>
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="statistics" options={{ title: "Statistics" }}></Tabs.Screen>
        <Tabs.Screen name="wallet" options={{ title: "Wallet" }}></Tabs.Screen>
        <Tabs.Screen name="more" options={{ title: "More" }}></Tabs.Screen>
      </Tabs>
    </TabHeight.Provider></MeasureTab.Provider>
    </View>
  )
}

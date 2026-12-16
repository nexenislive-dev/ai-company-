import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { palette } from '../lib/ui';
const tabs = [
  ['index','Chat','chatbubbles'],['team','Team','people'],['tasks','Tasks','checkbox'],
  ['terminal','Terminal','terminal'],['files','Files','folder'],['analytics','Analytics','stats-chart'],['deploy','Deploy','rocket']
] as const;
export default function Layout() {
  return <Tabs screenOptions={{headerStyle:{backgroundColor:palette.bg},headerTintColor:palette.text,tabBarStyle:{backgroundColor:palette.panel,borderTopColor:palette.line},tabBarActiveTintColor:palette.accent,tabBarInactiveTintColor:palette.muted}}>
    {tabs.map(([name,title,icon])=><Tabs.Screen key={name} name={name} options={{title,tabBarIcon:({color,size})=><Ionicons name={icon as any} color={color} size={size}/>,headerTitle:'AI Company Ultimate'}}/>)}
    <Tabs.Screen name="audit" options={{href:null,title:'Security Audit'}}/>
    <Tabs.Screen name="voice" options={{href:null,title:'Voice'}}/>
    <Tabs.Screen name="modules" options={{href:null,title:'Modules'}}/>
    <Tabs.Screen name="media" options={{href:null,title:'Media'}}/>
  </Tabs>;
}
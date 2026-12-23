import React from 'react';
import { ScrollView, View, Text, StyleSheet, ViewStyle } from 'react-native';
import { palette } from '../lib/ui';
export function Screen({children,style,scrollable=true}:{children:React.ReactNode;style?:ViewStyle;scrollable?:boolean}) { return scrollable ? <ScrollView style={s.root} contentContainerStyle={[s.content,style]} keyboardShouldPersistTaps="handled">{children}</ScrollView> : <View style={[s.root,style]}>{children}</View>; }
export function Heading({children}:{children:React.ReactNode}) { return <Text style={s.heading}>{children}</Text>; }
export function Card({children}:{children:React.ReactNode}) { return <View style={s.card}>{children}</View>; }
export function Muted({children}:{children:React.ReactNode}) { return <Text style={s.muted}>{children}</Text>; }
export const styles=StyleSheet.create({input:{backgroundColor:palette.panel2,color:palette.text,borderWidth:1,borderColor:palette.line,borderRadius:12,padding:13,marginVertical:7},button:{backgroundColor:palette.accent,padding:14,borderRadius:12,alignItems:'center',marginVertical:7},buttonText:{color:'#fff',fontWeight:'700'},text:{color:palette.text,fontSize:15,lineHeight:22},row:{flexDirection:'row',gap:8,alignItems:'center'},small:{color:palette.muted,fontSize:12}});
const s=StyleSheet.create({root:{flex:1,backgroundColor:palette.bg},content:{padding:16,gap:12,paddingBottom:40},heading:{fontSize:22,fontWeight:'800',color:palette.text,marginBottom:4},card:{backgroundColor:palette.panel,borderColor:palette.line,borderWidth:1,borderRadius:16,padding:14,gap:8},muted:{color:palette.muted,fontSize:13}});

import React from 'react';
import { Text } from 'react-native';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
export default function Voice(){return <Screen><Heading>Live Voice Agent</Heading><Card><Text style={styles.text}>Gemini Live voice transport is not connected in this build.</Text><Muted>Do not treat this screen as working voice chat. A secure ephemeral-token endpoint and WebSocket audio session must be implemented and tested before enabling the microphone.</Muted></Card></Screen>;}
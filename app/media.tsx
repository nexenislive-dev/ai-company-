import React from 'react';
import { Text } from 'react-native';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
export default function Media(){return <Screen><Heading>Media Studio</Heading><Card><Text style={styles.text}>Media generation and vision ingestion</Text><Muted>File selection/upload is available in Files. Image/PDF understanding and media generation require provider-specific backend actions and storage policies that are not enabled yet.</Muted></Card></Screen>;}
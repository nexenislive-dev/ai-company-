import React from 'react';
import { Text } from 'react-native';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
export default function Modules(){return <Screen><Heading>Cloud Modules</Heading><Card><Text style={styles.text}>Cloud-only module management</Text><Muted>Package installation/removal is intentionally disabled until the isolated cloud-runner service, allowlist, resource quotas and audit log are deployed. The mobile app never installs NPM packages locally.</Muted></Card></Screen>;}
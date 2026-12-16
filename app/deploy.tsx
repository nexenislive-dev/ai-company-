import React,{useState} from 'react';
import { Text,TextInput,Pressable } from 'react-native';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
import { runCompanyAction } from '../lib/ai';
import { palette } from '../lib/ui';
export default function Deploy(){
 const [repo,setRepo]=useState('nexenislive-dev/ai-company-'),[status,setStatus]=useState('No build triggered');
 const trigger=async()=>{setStatus('Requesting backend deployment...');try{const r:any=await runCompanyAction('deploy.github_eas',{repository:repo});setStatus(JSON.stringify(r));}catch(e){setStatus(String(e));}};
 return <Screen><Heading>GitHub & APK Deployment</Heading><Muted>Deployment requests must be handled by a secured server-side GitHub integration. EXPO_TOKEN must remain in GitHub Actions secrets.</Muted><Card><Text style={styles.text}>Repository</Text><TextInput value={repo} onChangeText={setRepo} style={styles.input} placeholderTextColor={palette.muted}/><Pressable onPress={trigger} style={styles.button}><Text style={styles.buttonText}>Request APK build</Text></Pressable><Text style={styles.text}>{status}</Text></Card><Card><Text style={styles.text}>Build profiles</Text><Text style={styles.small}>Preview creates an APK; production creates an Android App Bundle. An EAS project ID and valid EXPO_TOKEN are required.</Text></Card></Screen>;
}
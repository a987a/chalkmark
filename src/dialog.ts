// Pop-up messages that work in the iPhone app and in the Home Screen web app
// (React Native's Alert does nothing on the web).
import { Alert, Platform } from 'react-native';

const web = Platform.OS === 'web';

export function notify(title: string, message?: string) {
  if (web) window.alert(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}

export function confirm(title: string, message: string | undefined, ok: string, destructive = false): Promise<boolean> {
  if (web) return Promise.resolve(window.confirm(message ? `${title}\n\n${message}` : title));
  return new Promise(resolve =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: ok, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) }),
  );
}

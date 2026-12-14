import { Platform, Vibration } from 'react-native';
import * as Notifications from 'expo-notifications';
import { createAudioPlayer } from 'expo-audio';

const QUICK_JEK_SOUND = require('../../assets/quick_jek_notif.wav');
const CHANNEL_ID = 'quick-jek-alerts-v2';

// 5-second vibration pattern: 5 cycles of (800ms vibrate + 200ms pause) = 5000ms
export const VIBRATE_5S_PATTERN = [0, 800, 200, 800, 200, 800, 200, 800, 200, 800];

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

let channelReady = false;
let activePlayer = null;

export async function initQuickJekNotifications() {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      await Notifications.requestPermissionsAsync();
    }
    if (Platform.OS === 'android' && !channelReady) {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Quick Jek Notifikasi',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: VIBRATE_5S_PATTERN,
        sound: 'quick_jek_notif.wav',
        enableVibrate: true,
        lightColor: '#0057D9',
      });
      channelReady = true;
    }
  } catch (_) {}
}

export async function triggerQuickJekAlert(title, body) {
  try {
    Vibration.vibrate(VIBRATE_5S_PATTERN);
  } catch (_) {}

  try {
    if (activePlayer) {
      try { activePlayer.remove(); } catch (_) {}
      activePlayer = null;
    }
    const player = createAudioPlayer(QUICK_JEK_SOUND);
    activePlayer = player;
    player.play();
  } catch (_) {}

  try {
    await initQuickJekNotifications();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: title || 'Quick Jek',
        body: body || 'Ada pembaruan terbaru dari Quick Jek',
        sound: 'quick_jek_notif.wav',
        priority: Notifications.AndroidNotificationPriority.MAX,
        vibrate: VIBRATE_5S_PATTERN,
      },
      trigger: null,
    });
  } catch (_) {}
}

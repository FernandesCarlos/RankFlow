import { PermissionsAndroid, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { getStoredToken } from './auth';
import { API_BASE_URL } from '../config/api';

const FCM_TOKEN_KEY = 'rankflow.fcm-token.v1';

export function isPushNotificationsAvailable(): boolean {
  const isExpoGo =
    Constants.appOwnership === 'expo' ||
    String(Constants.executionEnvironment ?? '') === 'storeClient';

  return Platform.OS !== 'web' && !isExpoGo;
}

async function loadFirebaseMessaging() {
  if (!isPushNotificationsAvailable()) return null;

  try {
    return await import('@react-native-firebase/messaging');
  } catch {
    throw new Error(
      'O Firebase Messaging não está disponível neste aplicativo. Use um Development Build Android/iOS.'
    );
  }
}

async function saveTokenOnBackend(token: string): Promise<void> {
  const authToken = await getStoredToken();
  if (!authToken) throw new Error('Entre na sua conta para ativar as notificações.');

  const response = await fetch(`${API_BASE_URL}/api/push/register`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ token, platform: Platform.OS }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(typeof payload?.detail === 'string' ? payload.detail : 'Não foi possível registrar este dispositivo.');
  }

  await SecureStore.setItemAsync(FCM_TOKEN_KEY, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

async function requestNotificationPermission(
  messagingModule: NonNullable<Awaited<ReturnType<typeof loadFirebaseMessaging>>>
): Promise<void> {
  const messagingInstance = messagingModule.getMessaging();

  if (Platform.OS === 'android') {
    if (Number(Platform.Version) >= 33) {
      const permission = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        {
          title: 'Permitir notificações',
          message: 'O RankFlow precisa enviar lembretes dos seus treinos agendados.',
          buttonPositive: 'Permitir',
          buttonNegative: 'Agora não',
        },
      );
      if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
        throw new Error('Permissão de notificações negada. Você pode habilitá-la nos Ajustes do dispositivo.');
      }
    }
    return;
  }

  if (Platform.OS !== 'ios') {
    throw new Error('Notificações push estão disponíveis somente no Android e iOS.');
  }

  if (!messagingInstance.isDeviceRegisteredForRemoteMessages) {
    await messagingInstance.registerDeviceForRemoteMessages();
  }

  const authorization = await messagingInstance.requestPermission();
  const enabled =
    authorization === messagingModule.AuthorizationStatus.AUTHORIZED ||
    authorization === messagingModule.AuthorizationStatus.PROVISIONAL;
  if (!enabled) {
    throw new Error('Permissão de notificações negada. Você pode habilitá-la nos Ajustes do dispositivo.');
  }
}

export async function registerPushNotifications(): Promise<void> {
  const messagingModule = await loadFirebaseMessaging();
  if (!messagingModule) {
    throw new Error('Notificações push exigem um Development Build Android/iOS. Elas não funcionam no Expo Go ou na Web.');
  }

  await requestNotificationPermission(messagingModule);

  const token = await messagingModule.getMessaging().getToken();
  if (!token) throw new Error('O Firebase não forneceu um token para este dispositivo.');
  await saveTokenOnBackend(token);
}

export function listenForPushTokenRefresh(): () => void {
  let active = true;
  let unsubscribe = () => {};

  void loadFirebaseMessaging()
    .then((messagingModule) => {
      if (!active || !messagingModule) return;

      unsubscribe = messagingModule.getMessaging().onTokenRefresh((token: string) => {
        saveTokenOnBackend(token).catch((error) => {
          console.warn('Não foi possível atualizar o token FCM no backend:', error);
        });
      });
    })
    .catch((error) => {
      console.warn('Não foi possível iniciar o listener de atualização do token FCM:', error);
    });

  return () => {
    active = false;
    unsubscribe();
  };
}

export async function unregisterPushNotifications(): Promise<void> {
  const messagingModule = await loadFirebaseMessaging();
  if (!messagingModule) return;

  const authToken = await getStoredToken();
  const messagingInstance = messagingModule.getMessaging();
  let fcmToken = await SecureStore.getItemAsync(FCM_TOKEN_KEY);

  if (!fcmToken) {
    try {
      fcmToken = await messagingInstance.getToken();
    } catch {
      fcmToken = null;
    }
  }

  if (authToken && fcmToken) {
    const response = await fetch(`${API_BASE_URL}/api/push/register`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token: fcmToken }),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(typeof payload?.detail === 'string' ? payload.detail : 'Não foi possível remover o registro deste dispositivo.');
    }
  }

  await messagingInstance.deleteToken();
  await SecureStore.deleteItemAsync(FCM_TOKEN_KEY);
}

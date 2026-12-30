import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { dropInterruptedEventPhoto, EVENT_PICKER_KEY, toJpegDataUri } from '@/features/profile/pickAvatar';

const EVENT_PHOTO_PX = 960;
// Same limit as photos/header in firestore.rules: check here so the user gets a clear message.
const MAX_EVENT_PHOTO_CHARS = 300_000;

/** Lets the host pick a wide header photo. Resolves to a JPEG data URI, or null if they cancel. */
export default async function pickEventPhoto(): Promise<string | null> {
  await dropInterruptedEventPhoto();
  await AsyncStorage.setItem(EVENT_PICKER_KEY, '1');
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 1,
    });
    if (result.canceled || !result.assets?.[0]) return null;
    return await toJpegDataUri(result.assets[0].uri, EVENT_PHOTO_PX, MAX_EVENT_PHOTO_CHARS);
  } finally {
    await AsyncStorage.removeItem(EVENT_PICKER_KEY);
  }
}

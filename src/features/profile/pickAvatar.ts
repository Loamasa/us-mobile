import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// The photo lives inline on users/{uid}.avatarUrl (no Cloud Storage on the
// free plan). 256 px JPEG at 0.7 is about 15–30 KB; firestore.rules caps it.
const AVATAR_PX = 256;
// Same limit as avatarUrl in firestore.rules: check here so the user gets a clear message.
const MAX_AVATAR_CHARS = 100_000;

/** Set while the event photo picker is open, see pickEventPhoto.ts. */
export const EVENT_PICKER_KEY = 'eventPhotoPickerOpen';

/**
 * If Android killed the app while the event photo picker was open, that photo
 * is still waiting. Drop it, so it can't be saved as the profile photo.
 */
export async function dropInterruptedEventPhoto() {
  if (!(await AsyncStorage.getItem(EVENT_PICKER_KEY))) return;
  await ImagePicker.getPendingResultAsync();
  await AsyncStorage.removeItem(EVENT_PICKER_KEY);
}

/** Lets the user take or pick a square photo. Resolves to a JPEG data URI, or null if they cancel. */
export default async function pickAvatar(source: 'camera' | 'library'): Promise<string | null> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  };
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new Error('Allow camera access for us in your phone settings to take a photo.');
    }
  }
  await dropInterruptedEventPhoto();
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || !result.assets?.[0]) return null;
  return toJpegDataUri(result.assets[0].uri, AVATAR_PX, MAX_AVATAR_CHARS);
}

/**
 * Android can kill the app while the camera is open (low memory, or a
 * one-time camera permission being revoked). The photo then arrives on the
 * next launch: resolves to it as a data URI, or null if there is none.
 */
export async function pendingAvatar(): Promise<string | null> {
  await dropInterruptedEventPhoto();
  const pending = await ImagePicker.getPendingResultAsync();
  if (!pending || !('assets' in pending) || pending.canceled || !pending.assets?.[0]) return null;
  return toJpegDataUri(pending.assets[0].uri, AVATAR_PX, MAX_AVATAR_CHARS);
}

export async function toJpegDataUri(uri: string, width: number, maxChars: number): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  // Width only keeps the ratio: web has no square crop, and UserAvatar covers the circle anyway.
  context.resize({ width });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
  if (!saved.base64) throw new Error('Could not read the photo. Try another one.');
  const dataUri = `data:image/jpeg;base64,${saved.base64}`;
  if (dataUri.length > maxChars) throw new Error('This photo is too large. Try another one.');
  return dataUri;
}

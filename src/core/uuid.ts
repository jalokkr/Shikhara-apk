import 'react-native-get-random-values';
import { v7 as uuidv7 } from 'uuid';

/** Generates a time-sortable UUIDv7 on the device. */
export function newId(): string {
  return uuidv7();
}

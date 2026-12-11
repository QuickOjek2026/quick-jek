import { Platform } from 'react-native';

export const GOOGLE_MAPS_API_KEY = 'AIzaSyBBwY7KFXo0CtVVbYIOPad8EHU-dkq5w4U';

export const API_BASE_URL =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:8000/api/v1'
    : 'http://127.0.0.1:8000/api/v1';

export const COLORS = {
  blue: '#0057D9',
  brightBlue: '#0B63F6',
  darkBlue: '#081B3A',
  lightBlue: '#EBF3FF',
  yellow: '#FFC700',
  brightYellow: '#FACC15',
  lightYellow: '#FEF9C3',
  amberBg: '#FFFBEB',
  amberText: '#B45309',
  dark: '#0F172A',
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  muted: '#64748B',
  mutedLight: '#94A3B8',
  red: '#EF4444',
  redBg: '#FEF2F2',
};

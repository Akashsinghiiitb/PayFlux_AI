// ============================================
// PayFlux AI - Constants
// mobile/src/utils/constants.js
// ============================================
// App-wide constants — API URL, status maps, etc.

import { Platform } from 'react-native';

import Constants from 'expo-constants';

// Backend API base URL
// Android emulator uses 10.0.2.2 to reach host machine
// Physical devices in development need the host machine's IP address
const getDevelopmentHost = () => {
  const manifest = Constants.expoConfig || Constants.manifest || {};
  const hostUri = manifest.hostUri;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip) return ip;
  }
  return Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
};

const LOCAL_API_HOST = getDevelopmentHost();

export const API_BASE_URL = __DEV__
  ? `http://${LOCAL_API_HOST}:5000/api`
  : 'https://payflux-ai-backend.onrender.com/api';

// Payment status display config
export const PAYMENT_STATUS = {
  created: { label: 'Pending', color: '#FFB300' },
  authorized: { label: 'Authorized', color: '#448AFF' },
  captured: { label: 'Completed', color: '#00E676' },
  failed: { label: 'Failed', color: '#FF5252' },
  refunded: { label: 'Refunded', color: '#5A6378' },
  expired: { label: 'Expired', color: '#5A6378' },
};

// Queue status display config
export const QUEUE_STATUS = {
  queued: { label: 'Queued', color: '#FFB300', icon: 'clock' },
  processing: { label: 'Processing', color: '#448AFF', icon: 'sync' },
  synced: { label: 'Synced', color: '#00E676', icon: 'check-circle' },
  failed: { label: 'Failed', color: '#FF5252', icon: 'alert-circle' },
  cancelled: { label: 'Cancelled', color: '#5A6378', icon: 'x-circle' },
};

// Risk level display config
export const RISK_LEVELS = {
  low: { label: 'Low Risk', color: '#00E676' },
  medium: { label: 'Medium Risk', color: '#FFB300' },
  high: { label: 'High Risk', color: '#FF5252' },
  critical: { label: 'Critical', color: '#D50000' },
};

// AsyncStorage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: '@payflux_auth_token',
  USER_DATA: '@payflux_user_data',
  OFFLINE_QUEUE: '@payflux_offline_queue',
};

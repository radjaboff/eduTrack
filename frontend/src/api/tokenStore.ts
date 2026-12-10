// Refresh token saqlanadigan localStorage kaliti (TZ 3.3)
const REFRESH_TOKEN_KEY = 'edutrack.refresh';

// Access token faqat xotirada saqlanadi (modul o'zgaruvchisi)
let accessTokenMemory: string | null = null;

// Sessiya tugaganda chaqiriladigan callback (router orqali /login ga o'tkazish uchun)
let onSessionExpiredCallback: (() => void) | null = null;

// Xotiradan joriy access tokenni o'qiydi
export function getAccessToken(): string | null {
  return accessTokenMemory;
}

// Xotiradagi access tokenni yangilaydi
export function setAccessToken(token: string | null): void {
  accessTokenMemory = token;
}

// localStorage dan refresh tokenni o'qiydi
export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

// Refresh tokenni localStorage da saqlaydi yoki o'chiradi
export function setRefreshToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(REFRESH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  } catch {
    // Brauzer storage cheklangan bo'lsa xato yutiladi
  }
}

// Token juftligini bir vaqtda saqlaydi (login va refresh dan keyin)
export function saveTokenPair(accessToken: string, refreshToken: string): void {
  setAccessToken(accessToken);
  setRefreshToken(refreshToken);
}

// Barcha tokenlarni xotira va localStorage dan tozalaydi
export function clearTokens(): void {
  setAccessToken(null);
  setRefreshToken(null);
}

// Sessiya tugaganda bajariladigan hodisa tinglovchisini ro'yxatdan o'tkazadi
export function registerSessionExpiredHandler(handler: () => void): void {
  onSessionExpiredCallback = handler;
}

// Sessiya tugaganini e'lon qiladi va ro'yxatga olingan handler'ni chaqiradi
export function notifySessionExpired(): void {
  clearTokens();
  if (onSessionExpiredCallback) {
    onSessionExpiredCallback();
  }
}

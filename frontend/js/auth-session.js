const tokenKey = 'izicity-token';
const userKey = 'izicity-user';

if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
}

export function getAuthToken() {
    return sessionStorage.getItem(tokenKey);
}

export function getAuthUser() {
    const savedUser = sessionStorage.getItem(userKey);
    if (!savedUser) return null;

    try {
        return JSON.parse(savedUser);
    } catch {
        sessionStorage.removeItem(userKey);
        return null;
    }
}

export function setAuthState(token, user) {
    sessionStorage.setItem(tokenKey, token);
    sessionStorage.setItem(userKey, JSON.stringify(user));
}

export function setAuthUser(user) {
    sessionStorage.setItem(userKey, JSON.stringify(user));
}

export function clearAuthState() {
    sessionStorage.removeItem(tokenKey);
    sessionStorage.removeItem(userKey);
}

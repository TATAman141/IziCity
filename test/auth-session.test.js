import assert from 'node:assert/strict';
import test from 'node:test';

class MemoryStorage {
    #values = new Map();

    getItem(key) {
        return this.#values.get(key) ?? null;
    }

    setItem(key, value) {
        this.#values.set(key, String(value));
    }

    removeItem(key) {
        this.#values.delete(key);
    }
}

test('authentication state is tab-scoped and ignores legacy shared localStorage keys', async () => {
    const localStorage = new MemoryStorage();
    const sessionStorage = new MemoryStorage();
    localStorage.setItem('izicity-token', 'shared-old-token');
    localStorage.setItem(
        'izicity-user',
        JSON.stringify({
            id: 1,
            role: 'admin',
        }),
    );
    globalThis.localStorage = localStorage;
    globalThis.sessionStorage = sessionStorage;

    const authSession = await import('../frontend/js/auth-session.js');
    assert.equal(localStorage.getItem('izicity-token'), null);
    assert.equal(localStorage.getItem('izicity-user'), null);
    assert.equal(authSession.getAuthToken(), null);
    assert.equal(authSession.getAuthUser(), null);

    const user = {
        id: 7,
        role: 'user',
    };
    authSession.setAuthState('tab-user-token', user);
    assert.equal(authSession.getAuthToken(), 'tab-user-token');
    assert.deepEqual(authSession.getAuthUser(), user);
    assert.equal(localStorage.getItem('izicity-token'), null);

    authSession.clearAuthState();
    assert.equal(authSession.getAuthToken(), null);
    assert.equal(authSession.getAuthUser(), null);
});

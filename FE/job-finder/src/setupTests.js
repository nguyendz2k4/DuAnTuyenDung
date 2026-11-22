import '@testing-library/jest-dom';
import { TextEncoder, TextDecoder } from 'util';

global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

// Setup window mocks
window.matchMedia = window.matchMedia || function() {
    return {
        matches: false,
        addListener: function() {},
        removeListener: function() {}
    };
};

const origLocalStorageClear = window.localStorage.clear.bind(window.localStorage);
window.localStorage.clear = function() {
    origLocalStorageClear();
    window.sessionStorage.clear();
};

beforeEach(() => {
    window.sessionStorage.clear();
});

afterEach(() => {
    window.sessionStorage.clear();
});

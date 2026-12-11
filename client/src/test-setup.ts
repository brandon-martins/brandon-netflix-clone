import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

// `findBy*` and `waitFor` give up after one second by default, which is too tight for the first
// full-app render on a slow machine. A passing test still returns as soon as the element appears.
configure({ asyncUtilTimeout: 5000 });

// jsdom does not implement the native <dialog> methods or scrolling, so give it simple versions.
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}
window.scrollTo = () => {};

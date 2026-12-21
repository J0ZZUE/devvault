import { exec } from 'node:child_process';

// Patrones intencionalmente inseguros para probar reglas SAST propias (Semgrep CE).
export function runUnsafeEval(userInput) {
  return eval(userInput);
}

export function runUnsafeExec(target) {
  return exec('ls ' + target);
}

export function renderUnsafeHtml(el, html) {
  el.innerHTML = html;
}

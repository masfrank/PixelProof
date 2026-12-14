export function onboardingDocument({ complete = true, reference = false } = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>PixelProof onboarding</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#131916;color:#edf3ed;font:16px/1.5 system-ui,sans-serif}
main{width:min(calc(100% - 32px),428px);margin:clamp(24px,7vh,72px) auto;padding:clamp(18px,4vw,32px);background:#1b2420;border:1px solid #3b4d43;border-radius:12px}
small{font:600 12px monospace;color:#8be4aa;letter-spacing:.12em}
h1{margin:.45em 0 .25em;line-height:1.1;font-size:clamp(25px,5vw,34px)}
p{margin:0 0 18px}
label{display:block;font-size:14px}
input[type=email],button{margin:6px 0 14px;width:100%;padding:11px;font:inherit;border-radius:6px}
input[type=email]{background:#101712;color:#edf3ed;border:1px solid #60736a}
input:focus-visible,button:focus-visible{outline:2px solid #b0efbc;outline-offset:3px}
input[type=checkbox]{accent-color:#79dc9d}
button{margin-top:16px;background:#93e4aa;color:#152419;border:0;font-weight:650}
button:disabled{background:#657b6d;color:#131c16}
#result{min-height:1.5em;margin:0;color:#b5dfbd}
</style></head><body>
<main><small>PIXELPROOF / ONBOARDING-01</small><h1>Create a workspace</h1>
<p>Use a test email to complete this sample task.</p>
<form novalidate>
<label for="email">Work email</label><input id="email" type="email" required>
<label><input id="consent" type="checkbox"> I agree to the test terms</label>
<button type="submit" disabled>Create workspace</button><p id="result" role="status"></p>
</form></main>
${reference ? "" : `<script>
const form = document.querySelector('form');
const email = document.querySelector('#email');
const consent = document.querySelector('#consent');
const button = document.querySelector('button');
const result = document.querySelector('#result');
consent.addEventListener('change', () => { button.disabled = !consent.checked; });
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!consent.checked || !email.validity.valid) {
    result.textContent = 'Enter a valid email and accept the test terms.';
    return;
  }
  if (${complete}) result.textContent = 'Workspace created';
});
</script>`}
</body></html>`;
}

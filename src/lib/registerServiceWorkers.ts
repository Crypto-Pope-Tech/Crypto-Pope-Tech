function isPreviewHost(hostname: string) {
  return hostname.startsWith('id-preview--') || hostname.startsWith('preview--') ||
    hostname === 'lovableproject.com' || hostname.endsWith('.lovableproject.com') ||
    hostname === 'lovableproject-dev.com' || hostname.endsWith('.lovableproject-dev.com') ||
    hostname === 'beta.lovable.dev' || hostname.endsWith('.beta.lovable.dev');
}

async function removeAppWorker() {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.filter((item) => new URL(item.scope).origin === location.origin && item.active?.scriptURL.endsWith('/sw.js')).map((item) => item.unregister()));
}

export async function registerServiceWorkers() {
  if (!('serviceWorker' in navigator)) return;
  const blocked = !import.meta.env.PROD || window.self !== window.top || isPreviewHost(location.hostname) || new URLSearchParams(location.search).get('sw') === 'off';
  if (blocked) {
    await removeAppWorker();
    return;
  }
  await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.register('/notification-sw.js', { scope: '/notifications/' });
}
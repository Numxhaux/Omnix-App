(() => {
  // Called only when the user opens Control. The native directory client receives
  // the current short-lived bearer and never takes ownership of token refresh.
  if (location.origin !== 'https://www.omni-x.co.in' || window !== top) return null;
  if (!document.querySelector('.omnix-auth-shell')) return null;
  try {
    const session = JSON.parse(localStorage.getItem('omnix.supabase.auth'));
    const { access_token, expires_at, user } = session;
    if (typeof access_token !== 'string' || !access_token || access_token.length > 8192 ||
      !Number.isFinite(expires_at) || expires_at <= Date.now() / 1000 + 60 ||
      typeof user?.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(user.id)) return null;
    return { access_token, expires_at, user_id: user.id };
  } catch {
    return null;
  }
})()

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
    const profile = window.omnixControlProfile?.(user.id);
    const name = profile?.name || user.user_metadata?.full_name || user.user_metadata?.name;
    const photo = profile?.photo || user.user_metadata?.avatar_url;
    return {
      access_token, expires_at, user_id: user.id,
      name: typeof name === 'string' ? name.trim().slice(0, 100) : '',
      photo: typeof photo === 'string' && photo.length <= 1_000_000 &&
        /^(https:\/\/|data:image\/(?:png|jpeg|webp);base64,)/i.test(photo) ? photo : '',
    };
  } catch {
    return null;
  }
})()

use tauri::Url;

const AUTHORIZE_URL: &str = "https://qsaaipuaxcreiljnwcgs.supabase.co/auth/v1/authorize";
const WEB_CALLBACK: &str = "https://www.omni-x.co.in/auth/callback";
#[cfg(any(target_os = "android", test))]
pub(crate) const ANDROID_CALLBACK: &str = "in.co.omnix.workspace://auth/callback";

fn same_endpoint(candidate: &Url, endpoint: &str) -> bool {
    let mut url = candidate.clone();
    url.set_query(None);
    candidate.fragment().is_none() && url.as_str() == endpoint
}

fn one_parameter(url: &Url, name: &str) -> Option<String> {
    let mut values = url.query_pairs().filter(|(key, _)| key == name);
    let (_, value) = values.next()?;
    values.next().is_none().then(|| value.into_owned())
}

fn is_url_safe(value: &str) -> bool {
    value
        .bytes()
        .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_'))
}

pub(crate) fn google_challenge(url: &Url) -> Option<String> {
    if !same_endpoint(url, AUTHORIZE_URL)
        || one_parameter(url, "provider").as_deref() != Some("google")
        || one_parameter(url, "code_challenge_method").as_deref() != Some("s256")
    {
        return None;
    }

    let web_callback = Url::parse(&one_parameter(url, "redirect_to")?).ok()?;
    let challenge = one_parameter(url, "code_challenge")?;
    if !same_endpoint(&web_callback, WEB_CALLBACK)
        || challenge.len() != 43
        || !is_url_safe(&challenge)
    {
        return None;
    }

    Some(challenge)
}

pub(crate) fn browser_request(challenge: &str, redirect: &str) -> Url {
    // Omnix generated the challenge in the WebView. The verifier stays there.
    let mut request = Url::parse(AUTHORIZE_URL).expect("Supabase authorization URL");
    request.query_pairs_mut().extend_pairs([
        ("provider", "google"),
        ("code_challenge", challenge),
        ("code_challenge_method", "s256"),
        ("redirect_to", redirect),
    ]);
    request
}

pub(crate) fn web_callback(result: &str, endpoint: &str) -> Option<Url> {
    let result = Url::parse(result).ok()?;
    if !same_endpoint(&result, endpoint) || result.query_pairs().any(|(key, _)| key != "code") {
        return None;
    }

    let code = one_parameter(&result, "code")?;
    if !(1..=256).contains(&code.len()) || !is_url_safe(&code) {
        return None;
    }
    let mut callback = Url::parse(WEB_CALLBACK).expect("Omnix sign-in callback");
    callback
        .query_pairs_mut()
        .append_pair("code", &code)
        .append_pair("next", "/chat");
    Some(callback)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn google_request() -> Url {
        let mut url = Url::parse(AUTHORIZE_URL).unwrap();
        url.query_pairs_mut().extend_pairs([
            ("provider", "google"),
            ("code_challenge", &"a".repeat(43)),
            ("code_challenge_method", "s256"),
            ("redirect_to", WEB_CALLBACK),
        ]);
        url
    }

    #[test]
    fn browser_uses_existing_pkce_challenge_and_fixed_app_callback() {
        let url = google_request();
        let request = browser_request(&google_challenge(&url).unwrap(), ANDROID_CALLBACK);
        assert_eq!(
            one_parameter(&request, "code_challenge"),
            one_parameter(&url, "code_challenge")
        );
        assert_eq!(
            one_parameter(&request, "redirect_to").as_deref(),
            Some(ANDROID_CALLBACK)
        );
    }

    #[test]
    fn browser_rejects_invalid_authorization_requests() {
        let original = google_request();
        let base = original.as_str();
        for invalid in [
            base.replace("supabase.co", "example.com"),
            base.replace("www.omni-x.co.in", "example.com"),
            base.replace("s256", "plain"),
            format!("{base}&code_challenge={}", "b".repeat(43)),
        ] {
            assert!(google_challenge(&Url::parse(&invalid).unwrap()).is_none());
        }
    }

    #[test]
    fn only_a_single_authorization_code_returns_to_omnix() {
        let callback = web_callback(
            &format!("{ANDROID_CALLBACK}?code=some-code"),
            ANDROID_CALLBACK,
        )
        .unwrap();
        assert_eq!(
            callback.as_str(),
            format!("{WEB_CALLBACK}?code=some-code&next=%2Fchat")
        );
        for invalid in [
            format!("{ANDROID_CALLBACK}/other?code=some-code"),
            format!("{ANDROID_CALLBACK}?code=a&code=b"),
            format!("{ANDROID_CALLBACK}?code=a#access_token=b"),
            format!("{ANDROID_CALLBACK}?code=a&refresh_token=b"),
            format!("{ANDROID_CALLBACK}?error=access_denied"),
        ] {
            assert!(web_callback(&invalid, ANDROID_CALLBACK).is_none());
        }
    }
}

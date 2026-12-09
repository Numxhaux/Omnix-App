use semver::Version;
use serde_json::Value;
use std::time::Duration;
use tauri::Url;

pub const ACTION_URL: &str = "https://www.omni-x.co.in/.well-known/omnix-update";
pub const HELP_URL: &str = "https://www.omni-x.co.in/.well-known/omnix-update/help";
const IOS_ASSET: &str = "omnix-ios-store.txt";

#[derive(Clone)]
pub struct AvailableUpdate {
    pub version: Version,
    pub apple_url: Option<Url>,
    pub notes: String,
}

impl AvailableUpdate {
    pub fn apple_channel(&self) -> &str {
        match self.apple_url.as_ref().and_then(Url::host_str) {
            Some("testflight.apple.com") => "testflight",
            Some("apps.apple.com") => "app-store",
            _ => "",
        }
    }
}

fn repository() -> &'static str {
    option_env!("OMNIX_UPDATE_REPOSITORY").unwrap_or("bibek200620/Omnix-App")
}

#[cfg(desktop)]
pub fn releases_url() -> String {
    format!("https://github.com/{}/releases/latest", repository())
}

pub fn asset_name() -> Option<&'static str> {
    match std::env::consts::OS {
        "ios" => Some(IOS_ASSET),
        "macos" if cfg!(target_arch = "aarch64") => Some("omnix-macos-arm64.dmg"),
        "macos" => Some("omnix-macos-x64.dmg"),
        "windows" if cfg!(target_arch = "x86_64") => Some("omnix-windows-x64-setup.exe"),
        _ => None,
    }
}

pub async fn check(asset: &str) -> Option<AvailableUpdate> {
    let client = reqwest::Client::builder()
        .user_agent(concat!("Omnix/", env!("CARGO_PKG_VERSION")))
        .timeout(Duration::from_secs(8))
        .https_only(true)
        .tls_backend_preconfigured(release_tls()?)
        .build()
        .ok()?;
    let endpoint = format!("https://api.github.com/repos/{}/releases/latest", repository());
    let response = client.get(endpoint).send().await.ok()?.error_for_status().ok()?;
    let release = serde_json::from_slice(&bounded_body(response, 1_048_576).await?).ok()?;
    let version = available_version(&release, &Version::parse(env!("CARGO_PKG_VERSION")).ok()?, asset)?;
    let (apple_url, notes) = if asset == IOS_ASSET {
        let marker = release_asset(&release, asset)?;
        let url = format!(
            "https://github.com/{}/releases/download/v{version}/{IOS_ASSET}",
            repository()
        );
        if marker.get("browser_download_url")?.as_str()? != url {
            return None;
        }
        let response = client.get(url).send().await.ok()?.error_for_status().ok()?;
        let body = bounded_body(response, 4096).await?;
        let apple_url = apple_update_url(std::str::from_utf8(&body).ok()?.trim())?;
        let notes = release["body"].as_str().unwrap_or_default().trim().chars().take(5000).collect();
        (Some(apple_url), notes)
    } else {
        (None, String::new())
    };
    Some(AvailableUpdate { version, apple_url, notes })
}

async fn bounded_body(mut response: reqwest::Response, limit: usize) -> Option<Vec<u8>> {
    let mut body = Vec::new();
    while let Some(chunk) = response.chunk().await.ok()? {
        if chunk.len() > limit - body.len() {
            return None;
        }
        body.extend_from_slice(&chunk);
    }
    Some(body)
}

fn apple_update_url(value: &str) -> Option<Url> {
    let url = Url::parse(value).ok()?;
    if url.scheme() != "https" || url.port().is_some() || !url.username().is_empty() || url.password().is_some() {
        return None;
    }
    let mut path = url.path_segments()?;
    let valid = match url.host_str()? {
        "apps.apple.com" => {
            let id = path.next_back()?.strip_prefix("id")?;
            path.any(|segment| segment == "app") && !id.is_empty() && id.bytes().all(|byte| byte.is_ascii_digit())
        }
        "testflight.apple.com" => {
            path.next() == Some("join") && path.next().is_some_and(|code| {
                !code.is_empty() && code.bytes().all(|byte| byte.is_ascii_alphanumeric())
            }) && path.next().is_none()
        }
        _ => false,
    };
    valid.then_some(url)
}

fn release_tls() -> Option<rustls::ClientConfig> {
    // Bundled public roots let the native check run on Android without a Java verifier.
    let roots = rustls::RootCertStore::from_iter(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
    #[allow(deprecated, reason = "Ring builds with the Android NDK and supports GitHub's TLS endpoints")]
    let provider = rustls::crypto::ring::default_provider();
    Some(rustls::ClientConfig::builder_with_provider(provider.into())
        .with_safe_default_protocol_versions().ok()?
        .with_root_certificates(roots)
        .with_no_client_auth())
}

fn available_version(release: &Value, installed: &Version, asset: &str) -> Option<Version> {
    if release.get("draft")?.as_bool()? || release.get("prerelease")?.as_bool()? {
        return None;
    }
    let tag = release.get("tag_name")?.as_str()?.strip_prefix('v')?;
    let latest = Version::parse(tag).ok()?;
    if !latest.pre.is_empty() || latest.cmp_precedence(installed).is_le() {
        return None;
    }
    release_asset(release, asset).map(|_| latest)
}

fn release_asset<'a>(release: &'a Value, asset: &str) -> Option<&'a Value> {
    release.get("assets")?.as_array()?.iter().find(|item| {
        item["name"].as_str() == Some(asset) && item["state"].as_str() == Some("uploaded")
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn notices_only_new_stable_releases_with_a_matching_download() {
        let installed = Version::parse("0.1.4").unwrap();
        let asset = "omnix-android-debug.apk";
        let mut release = serde_json::json!({
            "tag_name": "v0.1.10", "draft": false, "prerelease": false,
            "assets": [{ "name": asset, "state": "uploaded" }],
        });
        assert_eq!(available_version(&release, &installed, asset).unwrap().to_string(), "0.1.10");
        assert!(available_version(&release, &installed, "omnix-android.apk").is_none());
        for tag in ["v0.1.4", "v0.1.3", "v0.2.0-beta.1", "vbroken"] {
            release["tag_name"] = tag.into();
            assert!(available_version(&release, &installed, asset).is_none(), "{tag}");
        }
        release["tag_name"] = "v0.2.0".into();
        release["draft"] = true.into();
        assert!(available_version(&release, &installed, asset).is_none());
    }

    #[test]
    fn ios_updates_open_an_apple_distribution_page() {
        for url in ["https://apps.apple.com/us/app/omnix/id1234", "https://testflight.apple.com/join/ABC123"] {
            assert!(apple_update_url(url).is_some(), "{url}");
        }
        for url in [
            "http://apps.apple.com/app/id1234",
            "https://apps.apple.com.example.org/us/app/omnix/id1234",
            "https://apps.apple.com:444/app/id1234",
            "https://testflight.apple.com/fake/ABC123",
            "https://testflight.apple.com/join/ABC123/extra",
        ] {
            assert!(apple_update_url(url).is_none(), "{url}");
        }
    }
}

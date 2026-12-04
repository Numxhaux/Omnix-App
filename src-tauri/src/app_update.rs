use semver::Version;
use serde_json::Value;
use std::time::Duration;

pub const ACTION_URL: &str = "https://www.omni-x.co.in/.well-known/omnix-update";

fn repository() -> &'static str {
    option_env!("OMNIX_UPDATE_REPOSITORY").unwrap_or("bibek200620/Omnix-App")
}

pub fn releases_url() -> String {
    format!("https://github.com/{}/releases/latest", repository())
}

pub fn asset_name() -> Option<&'static str> {
    match std::env::consts::OS {
        "android" if cfg!(debug_assertions) => Some("omnix-android-debug.apk"),
        "android" => Some("omnix-android.apk"),
        "ios" => Some("omnix-ios-store.txt"),
        "macos" if cfg!(target_arch = "aarch64") => Some("omnix-macos-arm64.dmg"),
        "macos" => Some("omnix-macos-x64.dmg"),
        "windows" if cfg!(target_arch = "x86_64") => Some("omnix-windows-x64-setup.exe"),
        _ => None,
    }
}

pub async fn check(asset: &str) -> Option<Version> {
    let client = reqwest::Client::builder()
        .user_agent(concat!("Omnix/", env!("CARGO_PKG_VERSION")))
        .timeout(Duration::from_secs(8))
        .https_only(true)
        .tls_backend_preconfigured(release_tls()?)
        .build()
        .ok()?;
    let endpoint = format!("https://api.github.com/repos/{}/releases/latest", repository());
    let response = client.get(endpoint).send().await.ok()?.error_for_status().ok()?;
    let release = serde_json::from_slice(&response.bytes().await.ok()?).ok()?;
    available_version(&release, &Version::parse(env!("CARGO_PKG_VERSION")).ok()?, asset)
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
    release.get("assets")?.as_array()?.iter().any(|item| {
        item["name"].as_str() == Some(asset) && item["state"].as_str() == Some("uploaded")
    }).then_some(latest)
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
}

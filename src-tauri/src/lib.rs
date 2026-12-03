use tauri::{Manager, Url, WebviewUrl, WebviewWindowBuilder};

#[cfg(any(desktop, target_os = "android", test))]
mod chrome_auth;
#[cfg(desktop)]
mod desktop_auth;

fn native_ui_script() -> String {
    let installer = include_str!("native_ui.js");
    let css = include_str!("native_ui.css");
    let css = serde_json::to_string(css).expect("serialize bundled native stylesheet");
    format!("({installer})({css});")
}

const APP_URL: &str = "https://www.omni-x.co.in/chat";
#[cfg(any(desktop, target_os = "android"))]
const LOGIN_URL: &str = "https://www.omni-x.co.in/login?redirect=%2Fchat";
const BROWSER_ACTION: &str = "https://www.omni-x.co.in/.well-known/omnix-open-browser";

fn is_browser_action(url: &Url) -> bool {
    url.as_str() == BROWSER_ACTION
}

fn can_open_web_page(url: &Url) -> bool {
    url.scheme() == "https" && !requires_system_browser(url) && !is_browser_action(url)
}

fn can_navigate(url: &Url) -> bool {
    match url.scheme() {
        "https" => can_open_web_page(url),
        "tauri" => url.host_str() == Some("localhost"),
        // Windows and Android use an HTTP origin for the bundled help screen.
        "http" => url.host_str() == Some("tauri.localhost"),
        _ => false,
    }
}

fn requires_system_browser(url: &Url) -> bool {
    url.host_str() == Some("accounts.google.com")
}

fn bundled_page(path: &str) -> Url {
    let origin = if cfg!(any(target_os = "windows", target_os = "android")) {
        "http://tauri.localhost"
    } else {
        "tauri://localhost"
    };
    Url::parse(&format!("{origin}/{path}")).expect("bundled URL")
}

fn show_sign_in_help<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window("main") {
        let page = if cfg!(target_os = "android") {
            "browser-sign-in.html"
        } else {
            "sign-in.html"
        };
        window.navigate(bundled_page(page))?;
    }
    Ok(())
}

#[cfg(target_os = "android")]
struct BrowserWorkspace<R: tauri::Runtime> {
    plugin: tauri::plugin::PluginHandle<R>,
    signing_in: std::sync::atomic::AtomicBool,
}

#[cfg(target_os = "android")]
fn open_browser_workspace(app: tauri::AppHandle) {
    tauri::async_runtime::spawn(async move {
        let browser = app.state::<BrowserWorkspace<tauri::Wry>>();
        if let Err(error) = browser
            .plugin
            .run_mobile_plugin_async::<()>("openWorkspace", serde_json::json!({ "url": APP_URL }))
            .await
        {
            eprintln!("Could not open the browser workspace: {error}");
        }
    });
}

#[cfg(target_os = "android")]
fn sign_in_with_chrome(app: tauri::AppHandle, challenge: String) {
    use std::sync::atomic::Ordering;

    tauri::async_runtime::spawn(async move {
        let browser = app.state::<BrowserWorkspace<tauri::Wry>>();
        if browser.signing_in.swap(true, Ordering::AcqRel) {
            return;
        }
        let request = chrome_auth::browser_request(&challenge, chrome_auth::ANDROID_CALLBACK);
        let result = browser
            .plugin
            .run_mobile_plugin_async::<Option<String>>(
                "signIn",
                serde_json::json!({ "url": request.as_str(), "callback": chrome_auth::ANDROID_CALLBACK }),
            )
            .await;
        browser.signing_in.store(false, Ordering::Release);
        let callback = match result {
            Ok(Some(uri)) => chrome_auth::web_callback(&uri, chrome_auth::ANDROID_CALLBACK),
            Ok(None) => None,
            Err(_) => {
                eprintln!("Chrome sign-in could not complete");
                None
            }
        };
        if let Some(window) = app.get_webview_window("main") {
            let destination =
                callback.unwrap_or_else(|| Url::parse(LOGIN_URL).expect("Omnix login URL"));
            if window.navigate(destination).is_err() {
                eprintln!("Could not return to Omnix after Chrome sign-in");
            }
        }
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(desktop)]
    let builder = builder.manage(desktop_auth::DesktopSignIn::default());
    #[cfg(target_os = "android")]
    let builder = builder.plugin(
        tauri::plugin::Builder::<_, ()>::new("browser-workspace")
            .setup(|app, api| {
                app.manage(BrowserWorkspace {
                    plugin: api.register_android_plugin(
                        "in.co.omnix.workspace",
                        "BrowserWorkspacePlugin",
                    )?,
                    signing_in: Default::default(),
                });
                Ok(())
            })
            .build(),
    );
    builder
        .setup(|app| {
            let mut config = app
                .config()
                .app
                .windows
                .first()
                .expect("Omnix window configuration")
                .clone();
            config.url = WebviewUrl::External(APP_URL.parse()?);
            let handle = app.handle().clone();
            let builder = WebviewWindowBuilder::from_config(app, &config)?
                .initialization_script(native_ui_script())
                .on_navigation(move |url| {
                    #[cfg(any(desktop, target_os = "android"))]
                    if let Some(challenge) = chrome_auth::google_challenge(url) {
                        #[cfg(desktop)]
                        desktop_auth::start(handle.clone(), challenge);
                        #[cfg(target_os = "android")]
                        sign_in_with_chrome(handle.clone(), challenge);
                        return false;
                    }
                    #[cfg(desktop)]
                    if url == &bundled_page(desktop_auth::CANCEL_PATH) {
                        handle.state::<desktop_auth::DesktopSignIn>().cancel();
                        return false;
                    }
                    #[cfg(target_os = "android")]
                    if is_browser_action(url) {
                        open_browser_workspace(handle.clone());
                        return false;
                    }
                    if requires_system_browser(url) {
                        let handle = handle.clone();
                        let _ = handle.clone().run_on_main_thread(move || {
                            if let Err(error) = show_sign_in_help(&handle) {
                                eprintln!("Could not display sign-in help: {error}");
                            }
                        });
                    }
                    can_navigate(url)
                });
            #[cfg(debug_assertions)]
            let builder = builder.on_page_load(|_, event| {
                if event.event() == tauri::webview::PageLoadEvent::Finished
                    && event.url().origin() == Url::parse(APP_URL).expect("workspace URL").origin()
                {
                    match event.url().path() {
                        "/login" => eprintln!("Omnix sign-in loaded"),
                        "/chat" => eprintln!("Omnix workspace loaded"),
                        _ => {}
                    }
                }
            });
            #[cfg(desktop)]
            let builder = desktop_menu(app.handle(), builder)?.on_new_window(|url, _| {
                if can_open_web_page(&url) {
                    tauri::webview::NewWindowResponse::Allow
                } else {
                    tauri::webview::NewWindowResponse::Deny
                }
            });
            builder.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("could not start Omnix");
}

#[cfg(desktop)]
fn desktop_menu<'a, R: tauri::Runtime>(
    handle: &tauri::AppHandle<R>,
    builder: WebviewWindowBuilder<'a, R, tauri::App<R>>,
) -> tauri::Result<WebviewWindowBuilder<'a, R, tauri::App<R>>> {
    use tauri::menu::{Menu, MenuItem, Submenu};
    let workspace = MenuItem::with_id(handle, "workspace", "Open Workspace", true, None::<&str>)?;
    let reload = MenuItem::with_id(handle, "reload", "Reload", true, Some("CmdOrCtrl+R"))?;
    let help = MenuItem::with_id(
        handle,
        "connection-help",
        "Connection Help",
        true,
        None::<&str>,
    )?;
    let menu = Menu::default(handle)?;
    menu.append(&Submenu::with_items(
        handle,
        "Workspace",
        true,
        &[&workspace, &reload, &help],
    )?)?;
    Ok(builder.menu(menu).on_menu_event(|window, event| {
        let Some(webview) = window.get_webview_window("main") else {
            return;
        };
        if matches!(event.id().as_ref(), "workspace" | "connection-help") {
            let state = window.state::<desktop_auth::DesktopSignIn>();
            if state.cancel() {
                return;
            }
        }
        let result = match event.id().as_ref() {
            "workspace" => webview.navigate(Url::parse(APP_URL).expect("workspace URL")),
            "reload" => webview.reload(),
            "connection-help" => webview.navigate(bundled_page("index.html")),
            _ => return,
        };
        if let Err(error) = result {
            eprintln!("Workspace menu action failed: {error}");
        }
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn destination_is_the_authenticated_omnix_entry_point() {
        let url = Url::parse(APP_URL).unwrap();
        assert_eq!(url.scheme(), "https");
        assert_eq!(url.host_str(), Some("www.omni-x.co.in"));
        assert_eq!(url.path(), "/chat");
        assert!(can_navigate(&url));
    }

    #[test]
    fn webview_blocks_disallowed_oauth_and_insecure_local_file_navigation() {
        for target in [
            "https://accounts.google.com/o/oauth2/v2/auth",
            "http://www.omni-x.co.in",
            "file:///etc/hosts",
            "data:text/html,example",
            "omnix://open",
        ] {
            assert!(!can_navigate(&Url::parse(target).unwrap()));
        }
    }

    #[test]
    fn bundled_sign_in_help_is_available_on_each_platform_origin() {
        for target in [
            "tauri://localhost/sign-in.html",
            "http://tauri.localhost/sign-in.html",
        ] {
            assert!(can_navigate(&Url::parse(target).unwrap()));
        }
    }

    #[test]
    fn browser_action_matches_only_the_fixed_omnix_url() {
        assert!(is_browser_action(&Url::parse(BROWSER_ACTION).unwrap()));
        assert!(!can_navigate(&Url::parse(BROWSER_ACTION).unwrap()));
        for target in [
            "https://example.com/.well-known/omnix-open-browser",
            "https://www.omni-x.co.in/.well-known/omnix-open-browser?next=https://example.com",
        ] {
            assert!(!is_browser_action(&Url::parse(target).unwrap()));
        }
    }
}

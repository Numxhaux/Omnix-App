use std::ffi::{CStr, CString, c_char};
use std::sync::Mutex;
use tauri::Manager;

use crate::{LOGIN_URL, chrome_auth};

type Completion = extern "C" fn(*const c_char);

unsafe extern "C" {
    fn omnix_ios_sign_in(url: *const c_char, scheme: *const c_char, complete: Completion);
    fn omnix_ios_open_website(url: *const c_char);
    fn omnix_ios_open_control(identity_script: *const c_char, show_inbox: u8);
}

static SIGN_IN: Mutex<Option<tauri::AppHandle>> = Mutex::new(None);

pub(crate) fn sign_in(app: tauri::AppHandle, challenge: &str) {
    {
        let mut pending = SIGN_IN.lock().expect("browser sign-in");
        if pending.is_some() {
            return;
        }
        *pending = Some(app);
    }
    let url = chrome_auth::browser_request(challenge, chrome_auth::MOBILE_CALLBACK);
    let address = CString::new(url.as_str()).expect("authorization URL");
    // Swift copies the strings before dispatching to the main actor.
    unsafe { omnix_ios_sign_in(address.as_ptr(), c"in.co.omnix.workspace".as_ptr(), finish) };
}

extern "C" fn finish(callback: *const c_char) {
    let Some(app) = SIGN_IN.lock().expect("browser sign-in").take() else {
        return;
    };
    let url = if callback.is_null() {
        None
    } else {
        // Swift supplies a NUL-terminated string for the duration of this callback.
        unsafe { CStr::from_ptr(callback) }
            .to_str()
            .ok()
            .and_then(|value| chrome_auth::web_callback(value, chrome_auth::MOBILE_CALLBACK))
    };
    let window = app.get_webview_window("main");
    let _ = app.run_on_main_thread(move || {
        if let Some(window) = window {
            let destination = url.unwrap_or_else(|| LOGIN_URL.parse().expect("Omnix login URL"));
            let _ = window.navigate(destination);
        }
    });
}

pub(crate) fn open_website(url: &str) {
    let address = CString::new(url).expect("browser URL");
    unsafe { omnix_ios_open_website(address.as_ptr()) };
}

pub(crate) fn open_control(show_inbox: bool) {
    let script =
        CString::new(include_str!("control_identity.js")).expect("Control identity script");
    unsafe { omnix_ios_open_control(script.as_ptr(), u8::from(show_inbox)) };
}

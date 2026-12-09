import AuthenticationServices
import SwiftUI
import UIKit
import WebKit

@MainActor
final class BrowserAuthentication: NSObject, ASWebAuthenticationPresentationContextProviding {
    static let shared = BrowserAuthentication()
    private var session: ASWebAuthenticationSession?

    func start(url: URL, scheme: String, completion: @escaping @MainActor (URL?) -> Void) {
        guard session == nil, Self.mainWindow != nil else {
            completion(nil)
            return
        }

        let attempt = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { url, _ in
            Task { @MainActor in
                self.session = nil
                completion(url)
            }
        }
        attempt.presentationContextProvider = self
        session = attempt
        if !attempt.start() {
            session = nil
            completion(nil)
        }
    }

    static var mainWindow: UIWindow? {
        UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .first(where: { $0.activationState == .foregroundActive })?.keyWindow
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        Self.mainWindow ?? ASPresentationAnchor()
    }
}

@_cdecl("omnix_ios_sign_in")
func omnixIOSSignIn(
    _ request: UnsafePointer<CChar>,
    _ scheme: UnsafePointer<CChar>,
    _ result: @escaping @convention(c) (UnsafePointer<CChar>?) -> Void
) {
    let scheme = String(cString: scheme)
    let url = URL(string: String(cString: request))
    Task { @MainActor in
        guard let url else {
            result(nil)
            return
        }
        BrowserAuthentication.shared.start(url: url, scheme: scheme) { callback in
            if let callback {
                callback.absoluteString.withCString { result($0) }
            } else {
                result(nil)
            }
        }
    }
}

@_cdecl("omnix_ios_open_website")
func omnixIOSOpenWebsite(_ address: UnsafePointer<CChar>) {
    guard let url = URL(string: String(cString: address)) else { return }
    Task { @MainActor in UIApplication.shared.open(url) }
}

struct WorkspaceProfile: Sendable {
    let name: String
    let photoURL: URL?
    let photoData: Data?

    init(_ values: [String: Any]) {
        name = String((values["name"] as? String ?? "").prefix(100))
        let photo = values["photo"] as? String ?? ""
        photoURL = photo.count <= 1_000_000 && photo.hasPrefix("https://") ? URL(string: photo) : nil
        let dataPrefixes = ["data:image/png;base64,", "data:image/jpeg;base64,", "data:image/webp;base64,"]
        if photo.count <= 1_000_000, let prefix = dataPrefixes.first(where: { photo.hasPrefix($0) }) {
            photoData = Data(base64Encoded: String(photo.dropFirst(prefix.count)))
        } else {
            photoData = nil
        }
    }
}

struct WorkspaceIdentity: Sendable {
    let accessToken: String?
    let expiresAt: Date?
    let userID: UUID
    let profile: WorkspaceProfile

    init?(_ result: Any?) {
        guard let values = result as? [String: Any],
              let rawID = values["user_id"] as? String, let id = UUID(uuidString: rawID)
        else { return nil }
        let token = values["access_token"] as? String
        accessToken = token.flatMap { !$0.isEmpty && $0.utf8.count <= 8192 ? $0 : nil }
        expiresAt = (values["expires_at"] as? TimeInterval).map { Date(timeIntervalSince1970: $0) }
        userID = id
        profile = WorkspaceProfile(values)
    }
}

@MainActor
private func findWebView(in view: UIView) -> WKWebView? {
    if let webView = view as? WKWebView { return webView }
    for child in view.subviews {
        if let webView = findWebView(in: child) { return webView }
    }
    return nil
}

@_cdecl("omnix_ios_open_control")
func omnixIOSOpenControl(_ identityScript: UnsafePointer<CChar>, _ showInbox: UInt8) {
    let script = String(cString: identityScript)
    Task { @MainActor in
        guard let root = BrowserAuthentication.mainWindow?.rootViewController,
              root.presentedViewController == nil else { return }

        let webView = findWebView(in: root.view)
        @MainActor func readWorkspace() async -> [String: Any]? {
            guard let webView, webView.url?.scheme == "https",
                  webView.url?.host == "www.omni-x.co.in", webView.url?.port == nil else { return nil }
            return (try? await webView.evaluateJavaScript(script)) as? [String: Any]
        }

        let context = await readWorkspace()
        guard root.presentedViewController == nil else { return }
        let appearance = (context?["theme"] as? String).flatMap { theme -> UIUserInterfaceStyle? in
            switch theme {
            case "dark": .dark
            case "light": .light
            default: nil
            }
        }
        let controller = UIHostingController(rootView: ControlView(
            identity: WorkspaceIdentity(context), showInbox: showInbox != 0,
            refreshIdentity: { WorkspaceIdentity(await readWorkspace()) }, close: { [weak root] in
                root?.dismiss(animated: true)
            }
        ))
        if let appearance { controller.overrideUserInterfaceStyle = appearance }
        controller.modalPresentationStyle = .fullScreen
        root.present(controller, animated: true)
    }
}

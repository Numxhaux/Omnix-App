import Foundation
import Observation
import OmuxSessions

@MainActor @Observable
final class PhoneAccount {
    static let scheme = "in.co.omnix.workspace"
    private(set) var session: SupabaseAccountSession?
    private var workspaceIdentity: WorkspaceIdentity?
    private(set) var devices: [AccountDevice] = []
    private(set) var error: String?
    private(set) var signingIn = false
    private(set) var checking = false
    private(set) var needsAuthorization = false
    @ObservationIgnored private let project = SupabaseProject.omnix
    @ObservationIgnored private var attempt: BrowserSignInAttempt?
    @ObservationIgnored private var request = UUID()

    var isSignedIn: Bool { workspaceIdentity != nil || session != nil }
    var verifiedEmail: String? { session?.identity.email }
    var workspaceProfile: WorkspaceProfile? { workspaceIdentity?.profile }
    var usesWorkspaceIdentity: Bool { workspaceIdentity != nil }
    init(workspaceIdentity: WorkspaceIdentity?) {
        self.workspaceIdentity = workspaceIdentity
        if workspaceIdentity == nil, let project {
            session = try? AccountKeychain(project: project).read()
        }
    }

    func authorizationURL() -> URL? {
        guard let project, !signingIn else { return nil }
        let attempt = BrowserSignInAttempt(scheme: Self.scheme, fixedCallback: true)
        self.attempt = attempt
        error = nil
        return attempt.authorizationURL(for: project)
    }

    func verify() {
        guard let url = authorizationURL() else { return }
        signingIn = true
        BrowserAuthentication.shared.start(url: url, scheme: Self.scheme) { [weak self] callback in
            Task { @MainActor in
                guard let self else { return }
                self.signingIn = false
                guard let callback else {
                    self.attempt = nil
                    return
                }
                if await self.handle(callback) {
                    await self.refreshDevices()
                }
            }
        }
    }

    func handle(_ callback: URL) async -> Bool {
        guard let project, let attempt, let result = attempt.result(from: callback) else { return false }
        self.attempt = nil
        guard case .code(let code) = result else {
            error = "Sign-in wasn’t completed in the browser."
            return true
        }
        request = UUID()
        checking = false
        signingIn = true
        defer { signingIn = false }
        do {
            let session = try await SupabaseAuthAPI(project: project).exchange(code: code, verifier: attempt.verifier)
            try AccountKeychain(project: project).write(session)
            workspaceIdentity = nil
            self.session = session
            needsAuthorization = false
            devices = []
            error = nil
        } catch {
            self.error = "Couldn’t complete Omnix sign-in. Try again."
        }
        return true
    }

    func refreshDevices() async {
        guard let project, isSignedIn, !checking else { return }
        let current = request
        checking = true
        defer { if request == current { checking = false } }
        do {
            let token: String
            if let workspaceIdentity {
                guard workspaceIdentity.expiresAt.timeIntervalSinceNow > 60 else {
                    throw BrowserAuthError.http(401)
                }
                token = workspaceIdentity.accessToken
            } else if let signedIn = session {
                if signedIn.expiresAt.timeIntervalSinceNow <= 60 {
                    let refreshed = try await SupabaseAuthAPI(project: project).refresh(signedIn)
                    guard request == current, session?.refreshToken == signedIn.refreshToken else { return }
                    try AccountKeychain(project: project).write(refreshed)
                    session = refreshed
                    token = refreshed.accessToken
                } else {
                    token = signedIn.accessToken
                }
            } else { return }
            let available = try await AccountDevices(project: project).list(token: token)
            guard request == current else { return }
            devices = available
            needsAuthorization = false
            error = nil
        } catch is CancellationError {
            return
        } catch {
            guard request == current else { return }
            if case BrowserAuthError.http(let status) = error, status == 400 || status == 401 || status == 403 {
                needsAuthorization = true
                devices = []
                self.error = "Account access needs to be verified again."
            } else {
                self.error = "Couldn’t check your devices. Your sign-in is saved."
            }
        }
    }

    func signOut() async {
        guard let project, let session else { return }
        do {
            try AccountKeychain(project: project).remove()
        } catch {
            self.error = error.localizedDescription
            return
        }
        request = UUID()
        self.session = nil
        attempt = nil
        devices = []
        error = nil
        checking = false
        needsAuthorization = false
        try? await SupabaseAuthAPI(project: project).signOut(session)
    }
}

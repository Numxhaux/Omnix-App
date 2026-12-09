import Foundation
import Observation
import OmuxSessions

@MainActor @Observable
final class PhoneAccount {
    private var workspaceIdentity: WorkspaceIdentity?
    private(set) var devices: [AccountDevice] = []
    private(set) var error: String?
    private(set) var checking = false
    private(set) var needsAuthorization = false
    @ObservationIgnored private let project = SupabaseProject.omnix
    @ObservationIgnored private let refreshIdentity: @MainActor () async -> WorkspaceIdentity?

    var isSignedIn: Bool { workspaceIdentity != nil }
    var workspaceProfile: WorkspaceProfile? { workspaceIdentity?.profile }

    init(workspaceIdentity: WorkspaceIdentity?, refreshIdentity: @escaping @MainActor () async -> WorkspaceIdentity?) {
        self.workspaceIdentity = workspaceIdentity
        self.refreshIdentity = refreshIdentity
    }

    func refreshDevices() async {
        guard let project, !checking else { return }
        checking = true
        defer { checking = false }

        let identity = await refreshIdentity()
        guard !Task.isCancelled else { return }
        if identity?.userID != workspaceIdentity?.userID { devices = [] }
        workspaceIdentity = identity
        if identity == nil {
            devices = []
            needsAuthorization = false
            error = nil
            return
        }
        guard let token = identity?.accessToken, let expiry = identity?.expiresAt, expiry > .now else {
            devices = []
            needsAuthorization = true
            error = "Mac discovery is unavailable for this session. You can still pair with a QR code."
            return
        }
        do {
            let available = try await AccountDevices(project: project).list(token: token)
            guard !Task.isCancelled else { return }
            devices = available
            needsAuthorization = false
            error = nil
        } catch is CancellationError {
            return
        } catch {
            if case BrowserAuthError.http(let status) = error, status == 401 || status == 403 {
                needsAuthorization = true
                devices = []
                self.error = "Open Omnix to refresh your account connection."
            } else {
                self.error = "Couldn’t check your devices. Try again."
            }
        }
    }
}

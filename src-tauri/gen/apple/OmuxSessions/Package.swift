// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "OmuxSessions",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [.library(name: "OmuxSessions", targets: ["OmuxSessions"])],
    targets: [.target(name: "OmuxSessions", resources: [.process("Resources")])]
)

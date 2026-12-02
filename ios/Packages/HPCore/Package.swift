// swift-tools-version: 6.2
import PackageDescription

let package = Package(
  name: "HPCore",
  platforms: [.iOS(.v26), .macOS(.v26)],
  products: [
    .library(name: "HPCore", targets: ["HPCore"])
  ],
  targets: [
    .target(name: "HPCore"),
    .testTarget(name: "HPCoreTests", dependencies: ["HPCore"]),
  ]
)

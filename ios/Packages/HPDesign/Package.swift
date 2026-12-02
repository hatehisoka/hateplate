// swift-tools-version: 6.2
import PackageDescription

let package = Package(
  name: "HPDesign",
  defaultLocalization: "en",
  platforms: [.iOS(.v26), .macOS(.v26)],
  products: [
    .library(name: "HPDesign", targets: ["HPDesign"])
  ],
  targets: [
    .target(name: "HPDesign", resources: [.process("Resources")]),
    .testTarget(name: "HPDesignTests", dependencies: ["HPDesign"]),
  ]
)

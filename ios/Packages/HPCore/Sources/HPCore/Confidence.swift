import Foundation

/// How sure the estimate is. Shown as a colored dot plus a word, never color alone.
public enum Confidence: String, Sendable, Hashable, Codable, CaseIterable {
  case high
  case medium
  case low
}

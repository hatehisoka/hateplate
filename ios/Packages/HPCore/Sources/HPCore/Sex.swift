import Foundation

/// Biological sex used by the Mifflin–St Jeor formula. Raw values match PWA 1.2 storage.
public enum Sex: String, Sendable, Hashable, Codable, CaseIterable {
  case male = "m"
  case female = "f"
}

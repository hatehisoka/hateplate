import Foundation

/// Where a food item came from. Re-analysis replaces only `ai` and `question` items
/// (docs/04-architecture.md, "Чернетка й повторний аналіз").
public enum ItemOrigin: String, Sendable, Hashable, Codable, CaseIterable {
  case ai
  case question
  case user
  case barcode
  case label
  case manual

  /// Items the model produced and may overwrite on re-analysis.
  public var isReplaceableByAnalysis: Bool {
    self == .ai || self == .question
  }
}

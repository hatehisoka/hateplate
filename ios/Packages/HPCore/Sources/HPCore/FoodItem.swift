import Foundation

/// One food in a meal: per-100 g values plus the eaten weight.
public struct FoodItem: Sendable, Hashable, Codable, Identifiable {
  public var id: UUID
  public var name: String
  public var grams: Double
  public var per100: Per100
  public var confidence: Confidence
  public var note: String?
  public var origin: ItemOrigin
  public var barcode: String?
  /// The user changed this item by hand; re-analysis must keep it.
  public var userEdited: Bool

  public init(
    id: UUID = UUID(), name: String, grams: Double, per100: Per100,
    confidence: Confidence = .medium, note: String? = nil, origin: ItemOrigin,
    barcode: String? = nil, userEdited: Bool = false
  ) {
    self.id = id
    self.name = name
    self.grams = grams
    self.per100 = per100
    self.confidence = confidence
    self.note = note
    self.origin = origin
    self.barcode = barcode
    self.userEdited = userEdited
  }

  public var totals: Nutrients {
    per100.scaled(toGrams: grams)
  }
}

extension Sequence<FoodItem> {
  /// Sum of item totals (PWA 1.2 `sumItems`), unrounded.
  public var totals: Nutrients {
    reduce(.zero) { $0 + $1.totals }
  }
}
